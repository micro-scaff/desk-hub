import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  join,
  resolve
} from "node:path";

import downloadOffice from "./download.mjs";
import extractOffice from "./extract.mjs";
import officeRelease from "./release.mjs";

/** 开发和预览使用与安装包同源的引擎。版本不变时复用项目缓存。 */
async function prepareDevelopment() {
  const release = officeRelease(process.platform, process.arch, false);

  const root = resolve(".cache/office-runtime");

  const directory = join(root, `${process.platform}-${process.arch}`);

  const engine = release.mac ? "office/LibreOffice.app/Contents/MacOS/soffice" : "office/program/soffice.com";

  if (existsSync(join(directory, release.hash)) && existsSync(join(directory, engine)) &&
      (release.mac || existsSync(join(directory, "office/program/vcruntime140.dll")))) {
    return;
  }

  const installer = await downloadOffice(release);

  mkdirSync(root, {
    recursive: true
  });

  const stage = mkdtempSync(join(root, "stage-"));

  try {
    await extractOffice(installer, join(stage, "office"), release.mac);

    if (!existsSync(join(stage, engine))) {
      throw new Error("内置 LibreOffice 不完整。");
    }

    writeFileSync(join(stage, release.hash), release.full);

    rmSync(directory, {
      recursive: true,
      force: true
    });
    renameSync(stage, directory);
  } finally {
    rmSync(stage, {
      recursive: true,
      force: true
    });
  }
}

if (import.meta.main) {
  await prepareDevelopment();
}

export default prepareDevelopment;
