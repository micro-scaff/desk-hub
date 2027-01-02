/** 为普通 Windows 和 Win7 构建对应架构的窗口枚举助手。 */
import {
  execFileSync
} from "node:child_process";
import {
  copyFileSync,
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
import visualStudio from "./visual-studio.ts";

type TArchitecture = "ia32" | "x64";

const target = "window-snapshot.exe";

/**
 * 通过 MSVC 编译窗口助手，兼容版显式选择 v143 的完整工具集版本。
 * @param arch 目标处理器架构。
 * @param cwd 本次编译使用的临时目录。
 * @param win7 是否构建 Windows 7 兼容版。
 * @returns 已使用 MSVC 完成编译时返回 true，缺少工具集时允许尝试其他编译器。
 */
function compileWithMsvc(arch: TArchitecture, cwd: string, win7: boolean): boolean {
  const studio = visualStudio(win7);

  if (!studio) {
    return false;
  }

  const environment = join(studio.installation, "VC", "Auxiliary", "Build", "vcvarsall.bat");

  const platform = arch === "x64" ? "x64" : (win7 ? "x64_x86" : "x86");

  const version = studio.compatible ? ` -vcvars_ver=${studio.compatible.version}` : "";

  // 只向命令解释器传递固定的批处理名。工具链路径经环境变量传入，兼容空格。
  writeFileSync(join(cwd, "compile.cmd"), [
    "@echo off",
    `call "%DESKHUB_VCVARS%" ${platform}${version} || exit /b 1`,
    `cl /nologo /utf-8 /O2 /MT /Fe${target} winWindows.c user32.lib dwmapi.lib /link /SUBSYSTEM:CONSOLE,6.01`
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

  return true;
}

function crossCompile(arch: TArchitecture, cwd: string): boolean {
  const gcc = arch === "x64" ? "x86_64-w64-mingw32-gcc" : "i686-w64-mingw32-gcc";

  const triple = arch === "x64" ? "x86_64-windows.win7-gnu" : "x86-windows.win7-gnu";

  for (const compiler of [
    gcc,
    "zig"
  ]) {
    const args = compiler === "zig" ? [
      "cc",
      "-target",
      triple
    ] : [];

    try {
      execFileSync(compiler, [
        ...args,
        "-Os",
        "-s",
        "-o",
        target,
        "winWindows.c",
        "-luser32",
        "-ldwmapi"
      ], {
        cwd,
        stdio: "inherit"
      });

      return true;
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) {
        throw error;
      }
    }
  }

  return false;
}

/**
 * 为本次 Windows 构建生成同架构的窗口枚举程序，使用独立目录隔离临时文件。
 * @param arch 目标架构。
 * @param directory 主进程输出目录。
 * @param win7 是否构建 Windows 7 兼容版，默认使用常规 Windows 工具集。
 * @throws 目标架构不受支持、编译失败或持续集成环境缺少编译器时抛出。
 * @returns {void} 无返回值。
 */
function buildWindowSnapshot(arch: string, directory: string, win7 = false): void {
  if (arch !== "ia32" && arch !== "x64") {
    throw new Error("窗口识别仅支持 Windows x64 和 ia32 构建。");
  }

  const cwd = mkdtempSync(join(tmpdir(), "deskhub-windows-"));

  const output = join(directory, target);

  try {
    copyFileSync(resolve("src/platform/screens/winWindows.c"), join(cwd, "winWindows.c"));

    if (!compileWithMsvc(arch, cwd, win7) && !crossCompile(arch, cwd)) {

      // 双架构打包复用输出目录，不能沿用上次生成的其他架构程序。
      rmSync(output, {
        force: true
      });
      const tools = win7 ? "Visual Studio C++ v143 14.44（x86/x64）" : "Visual Studio C++";

      const message = `缺少 ${arch} 编译器。请安装 ${tools}、MinGW-w64 或 Zig 0.13.0 以启用截图窗口识别。`;

      if (process.env.GITHUB_ACTIONS === "true") {
        throw new Error(message);
      }

      console.warn(`${message} 本次构建保留手动框选。`);

      return;
    }

    const file = join(cwd, target);

    checkExecutable(file, arch, true);
    copyFileSync(file, output);
  } finally {
    cleanupBuildTemp(cwd);
  }
}

if (import.meta.main) {
  buildWindowSnapshot(process.argv[2], process.argv[3], process.argv[4] === "--win7");
}

export default buildWindowSnapshot;
