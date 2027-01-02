/** 编译并校验 Windows 指定应用音频采集助手。 */
import {
  execFileSync
} from "node:child_process";
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  join,
  resolve
} from "node:path";

import {
  checkExecutable
} from "./check-win.ts";
import cleanupBuildTemp from "./cleanup-build-temp.ts";

function toolchain(): string | undefined {
  const root = process.env["ProgramFiles(x86)"] ?? process.env.ProgramFiles;

  if (process.platform !== "win32" || !root) {
    return;
  }

  const where = join(root, "Microsoft Visual Studio", "Installer", "vswhere.exe");

  if (!existsSync(where)) {
    return;
  }

  const path = execFileSync(where, [
    "-latest",
    "-products",
    "*",
    "-requires",
    "Microsoft.VisualStudio.Component.VC.Tools.x86.x64",
    "-property",
    "installationPath",
    "-utf8"
  ], {
    encoding: "utf8"
  }).trim();

  return path ? join(path, "VC", "Auxiliary", "Build", "vcvarsall.bat") : undefined;
}

/**
 * 用目标架构的 MSVC 和 Windows SDK 编译指定应用声音采集助手，隔离中间文件并检查输出架构。
 * @param arch Windows 目标架构，仅支持 x64 或 ia32。
 * @param directory 主进程构建目录。
 * @returns {void} 缺少工具链时移除旧架构输出并提示当前构建不提供应用声音隔离。
 */
function buildAppAudio(arch: string, directory: string): void {
  if (arch !== "x64" && arch !== "ia32") {
    throw new Error("应用音频采集仅支持 Windows x64 和 ia32 构建。");
  }

  const target = "app-audio.exe";

  const output = join(directory, target);

  const environment = toolchain();

  if (!environment) {
    rmSync(output, {
      force: true
    });
    console.warn("未找到 MSVC 和 Windows SDK，当前构建跳过指定窗口音频助手。");

    return;
  }

  const cwd = mkdtempSync(join(tmpdir(), "deskhub-app-audio-"));

  try {
    copyFileSync(resolve("src/modules/screen-recorder/main/winAudio.cpp"), join(cwd, "winAudio.cpp"));
    writeFileSync(join(cwd, "compile.cmd"), [
      "@echo off",
      `call "%DESKHUB_VCVARS%" ${arch === "x64" ? "x64" : "x86"} || exit /b 1`,
      `cl /nologo /std:c++17 /utf-8 /EHsc /MT /O2 /Fe${target} winAudio.cpp user32.lib ole32.lib mmdevapi.lib`
    ].join("\r\n"));
    execFileSync("cmd.exe", [
      "/d",
      "/c",
      "compile.cmd"
    ], {
      cwd,
      env: {
        ...process.env,
        DESKHUB_VCVARS: environment
      },
      stdio: "inherit"
    });
    const file = join(cwd, target);

    checkExecutable(file, arch);
    copyFileSync(file, output);
  } finally {
    cleanupBuildTemp(cwd);
  }
}

if (import.meta.main) {
  buildAppAudio(process.argv[2], process.argv[3]);
}

export default buildAppAudio;
