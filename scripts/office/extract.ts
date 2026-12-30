import {
  execFileSync
} from "node:child_process";
import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  rmSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  basename,
  dirname,
  join
} from "node:path";

import windowsRuntime from "./windowsRuntime.ts";

function macBundle(source: string, target: string, temp: string): void {
  const mount = join(temp, "volume");

  execFileSync("/usr/bin/hdiutil", [
    "attach",
    "-readonly",
    "-nobrowse",
    "-noautoopen",
    "-mountpoint",
    mount,
    source
  ]);

  try {
    execFileSync("/usr/bin/ditto", [
      join(mount, "LibreOffice.app"),
      join(target, "LibreOffice.app")
    ]);
  } finally {
    execFileSync("/usr/bin/hdiutil", [
      "detach",
      mount
    ]);
  }
}

async function windowsBundle(source: string, target: string, temp: string): Promise<void> {
  if (process.platform === "win32") {

    // 管理镜像仅展开 MSI，既不在构建机安装程序，也不会在用户电脑运行安装向导。
    execFileSync("msiexec.exe", [
      "/a",
      source,
      "/qn",
      "/norestart",
      `TARGETDIR=${temp}`
    ], {
      timeout: 300_000
    });
  } else {
    try {
      execFileSync("msiextract", [
        "-C",
        temp,
        source
      ], {
        stdio: [
          "ignore",
          "ignore",
          "inherit"
        ]
      });
    } catch (error) {
      throw new Error("跨平台解包 Windows 版 LibreOffice 需要 msitools（msiextract）。", {
        cause: error
      });
    }
  }

  const [
    entry
  ] = globSync("**/program/soffice.com", {
    cwd: temp
  });

  if (!entry) {
    throw new Error("LibreOffice MSI 中没有找到 program/soffice.com。");
  }

  const directory = dirname(dirname(join(temp, entry)));

  cpSync(directory, target, {
    recursive: true,
    filter(file) {
      return !basename(file).toLowerCase().endsWith(".msi");
    }
  });
  await windowsRuntime(temp, join(target, "program"), source);
}

/**
 * 从已校验的安装包中提取文档引擎和运行依赖。
 * @param source 安装包路径。
 * @param target 引擎输出目录。
 * @param mac 是否按 macOS 磁盘镜像解包，其他情况按 Windows MSI 解包。
 * @returns 解包完成并清理临时目录后结束。
 */
export default async function extractOffice(source: string, target: string, mac: boolean): Promise<void> {
  const temp = mkdtempSync(join(tmpdir(), "deskhub-engine-"));

  mkdirSync(target, {
    recursive: true
  });

  try {
    if (mac) {
      macBundle(source, target, temp);
    } else {
      await windowsBundle(source, target, temp);
    }
  } finally {

    // 若卸载卷失败，绝不递归操作仍在挂载的镜像。
    if (!existsSync(join(temp, "volume", "LibreOffice.app"))) {
      rmSync(temp, {
        recursive: true,
        force: true,
        maxRetries: 3
      });
    }
  }
}
