import {
  getPath7za
} from "app-builder-lib/out/toolsets/7zip.js";

import {
  execFileSync
} from "node:child_process";
import {
  copyFileSync,
  mkdirSync,
  readdirSync
} from "node:fs";
import {
  basename,
  dirname,
  join
} from "node:path";

import {
  executableInfo
} from "../check-win.mjs";

// 26.8.3 同时带有 x64、ARM64 两组同名 DLL，展开 MSI 时后者可能覆盖前者。
// 直接在已校验的安装包中查找嵌入的 CAB，保留原始文件名里的架构后缀。
async function unpackX64(installer, root, copy) {
  const folder = join(root, "runtime-x64");

  execFileSync(await getPath7za(), [
    "e",
    "-tCab:s64m",
    `-o${folder}`,
    installer,
    "*140*.dll_amd64.*"
  ], {
    timeout: 180_000,
    windowsHide: true
  });

  for (const file of readdirSync(folder)) {
    copy(join(folder, file), file.replace(/_amd64\..+$/i, ""));
  }
}

// 便携版不会执行 MSI 安装步骤，必须将对应的运行库放到进程所在目录。
export default async function windowsRuntime(root, program, installer) {
  const {
    arch
  } = executableInfo(join(program, "soffice.bin"));

  const required = new Set([
    "msvcp140.dll",
    "msvcp140_1.dll",
    "msvcp140_2.dll",
    "msvcp140_atomic_wait.dll",
    "vcruntime140.dll"
  ]);

  if (arch === "x64") {
    required.add("vcruntime140_1.dll");
  }

  const runtime = /^(?:msvcp140(?:_\w+)?|vcruntime140(?:_\w+)?|concrt140|vccorlib140)\.dll$/i;

  function copy(source, name) {
    if (!runtime.test(name) || executableInfo(source).arch !== arch) {
      return;
    }

    copyFileSync(source, join(program, name));
    required.delete(name.toLowerCase());
  }

  // 官方 MSI 将字体放在独立目录，改用 LibreOffice 自身的私有字体目录。
  const fonts = join(dirname(program), "share/fonts/truetype");

  mkdirSync(fonts, {
    recursive: true
  });

  const files = readdirSync(root, {
    recursive: true,
    withFileTypes: true
  });

  for (const file of files) {
    if (!file.isFile()) {
      continue;
    }

    const source = join(file.parentPath, file.name);

    const folder = basename(file.parentPath);

    if ((/^fonts(?:folder)?$/i).test(folder) && (/\.(?:ttf|otf)$/i).test(file.name)) {
      copyFileSync(source, join(fonts, file.name));
    }

    // 32 位安装包还包含资源管理器扩展自己的运行库。
    if (folder.toLowerCase() !== "shlxthdl") {
      copy(source, file.name);
    }
  }

  if (required.size > 0 && arch === "x64" && installer) {
    await unpackX64(installer, root, copy);
  }

  if (required.size > 0) {
    throw new Error(`LibreOffice 缺少 ${arch} 运行库：${[
      ...required
    ].join("、")}`);
  }
}
