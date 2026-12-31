import type {
  AfterPackContext
} from "app-builder-lib";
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

import bundle from "../recorder/bundle.ts";
import checkWasm from "../check-wasm.ts";
import checkWindowsPackage, {
  checkExecutable
} from "../check-win.ts";
import downloadOffice from "./download.ts";
import extractOffice from "./extract.ts";
import officeRelease from "./release.ts";

function verifyEngine(target: string, mac: boolean): void {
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
    "scripts/office/verify.ts",
    engine
  ], {
    stdio: "inherit",
    timeout: 390_000,
    windowsHide: true
  });
}

/**
 * 在应用签名前校验目标平台依赖，装入文档引擎并写入许可与源码说明。
 * @param context electron-builder 提供的目标平台、架构和应用输出路径。
 * @returns 文档引擎和依赖检查完成后结束。
 */
export default async function afterPack(context: AfterPackContext): Promise<void> {
  checkWindowsPackage(context);
  const win7 = context.packager.config.electronVersion?.startsWith("22.") ?? false;

  const release = officeRelease(context.electronPlatformName, Arch[context.arch], win7);

  const installer = await downloadOffice(release);

  const resources = release.mac ? "DeskHub.app/Contents/Resources" : "resources";

  if (release.mac) {
    checkWasm(join(context.appOutDir, resources, "app.asar.unpacked/node_modules"), "macOS");
  }

  await bundle(join(context.appOutDir, resources, "recorder"), context.electronPlatformName, Arch[context.arch], win7);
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
