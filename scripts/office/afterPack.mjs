import {
  Arch
} from "electron-builder";

import {
  execFileSync
} from "node:child_process";
import {
  existsSync,
  globSync,
  writeFileSync
} from "node:fs";
import {
  join
} from "node:path";

import checkWasm from "../check-wasm.mjs";
import checkWindowsPackage, {
  checkExecutable
} from "../check-win.mjs";
import downloadOffice from "./download.mjs";
import extractOffice from "./extract.mjs";
import officeRelease from "./release.mjs";

function verifyEngine(target, mac) {
  const engine = join(target, mac ? "LibreOffice.app/Contents/MacOS/soffice" : "program/soffice.com");

  const licenses = globSync("**/LICENSE*", {
    cwd: target
  });

  if (!existsSync(engine) || licenses.length === 0 || (!mac && !existsSync(join(target, "program/soffice.bin")))) {
    throw new Error(`LibreOffice 文件或许可证缺失：${target}`);
  }

  if (!mac && process.platform !== "win32") {
    return;
  }

  // 在各自的原生构建机上验证安装包内的实际程序和 PDF 过滤器，不使用 PATH 中的程序。
  execFileSync(process.execPath, [
    "--import",
    "./tests/register.mjs",
    "scripts/office/verify.mjs",
    engine
  ], {
    stdio: "inherit",
    timeout: 390_000,
    windowsHide: true
  });
}

export default async function afterPack(context) {
  checkWindowsPackage(context);
  const win7 = context.packager.config.electronVersion?.startsWith("22.");

  const release = officeRelease(context.electronPlatformName, Arch[context.arch], win7);

  const installer = await downloadOffice(release);

  const resources = release.mac ? "DeskHub.app/Contents/Resources" : "resources";

  if (release.mac) {
    checkWasm(join(context.appOutDir, resources, "app.asar.unpacked/node_modules"), "macOS");
  }

  const target = join(context.appOutDir, resources, "office");

  console.info(`装入 LibreOffice ${release.full} → ${target}`);
  await extractOffice(installer, target, release.mac);

  if (!release.mac) {
    for (const file of [
      "soffice.com",
      "soffice.bin",
      "soffice.exe",
      "mergedlo.dll"
    ]) {
      checkExecutable(join(target, "program", file), Arch[context.arch], win7);
    }
  }

  verifyEngine(target, release.mac);
  writeFileSync(join(target, "NOTICE.txt"), [
    `LibreOffice ${release.full} © The Document Foundation and contributors.`,
    "DeskHub includes the unmodified LibreOffice binaries as a separate local conversion tool.",
    "See the accompanying LibreOffice LICENSE files for the MPL 2.0 and third-party terms.",
    "https://www.libreoffice.org/licenses/",
    `Source code for this exact release: ${release.source}`,
    ""
  ].join("\n"));
}
