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

import windowsRuntime from "./windowsRuntime.mjs";

function macBundle(source, target, temp) {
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

async function windowsBundle(source, target, temp) {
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

export default async function extractOffice(source, target, mac) {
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
