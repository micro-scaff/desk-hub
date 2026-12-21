import {
  Arch
} from "electron-builder";

import {
  closeSync,
  existsSync,
  openSync,
  readSync,
  readdirSync
} from "node:fs";
import {
  join
} from "node:path";

// 文件名无法证明二进制文件的实际平台。逐个检查 Electron、原生模块及关联 DLL 的 PE 头。
export function executableInfo(file) {
  const fd = openSync(file, "r");

  try {
    const header = Buffer.alloc(80);

    // DOS 头 0x3C 处的 e_lfanew 指向 PE 签名。
    if (readSync(fd, header, 0, 64, 0) !== 64 || header.toString("ascii", 0, 2) !== "MZ" ||
        readSync(fd, header, 0, header.length, header.readUInt32LE(60)) !== header.length) {
      throw new Error(`Windows 可执行文件头不完整：${file}`);
    }

    const machine = header.readUInt16LE(4);

    // PE32 和 PE32+ 在相同位置记录操作系统版本和子系统版本。Win7 的版本号为 6.1。
    function needsNewerWindows(offset) {
      const major = header.readUInt16LE(offset);

      return major > 6 || (major === 6 && header.readUInt16LE(offset + 2) > 1);
    }

    if (header.readUInt32LE(0) !== 0x45_50 || (machine !== 0x1_4C && machine !== 0x86_64 && machine !== 0xAA_64)) {
      throw new Error(`不支持的 Windows 可执行文件：${file}`);
    }

    return {
      arch: machine === 0x1_4C ? "ia32" : (machine === 0x86_64 ? "x64" : "arm64"),
      needsNewerWindows: needsNewerWindows(64) || needsNewerWindows(72)
    };
  } finally {
    closeSync(fd);
  }
}

export function checkExecutable(file, arch, win7) {
  const info = executableInfo(file);

  if (info.arch !== arch) {
    throw new Error(`${file} 不是 Windows ${arch} 可执行文件`);
  }

  if (win7 && info.needsNewerWindows) {
    throw new Error(`${file} 不兼容 Windows 7 ${arch}`);
  }
}

// npm 可以静默跳过可选依赖。检查实际解包目录，避免生成启动即崩溃的安装包。
export default function checkWindowsPackage(context) {
  if (context.electronPlatformName !== "win32") {
    return;
  }

  const arch = Arch[context.arch];

  const modules = join(context.appOutDir, "resources", "app.asar.unpacked", "node_modules");

  const win7 = context.packager.config.electronVersion?.startsWith("22.");

  checkExecutable(join(context.appOutDir, "DeskHub.exe"), arch, win7);

  if (win7) {
    for (const file of [
      `sharp-win32-${arch}.node`,
      "libvips-42.dll",
      "libvips-cpp.dll",
      "libglib-2.0-0.dll",
      "libgobject-2.0-0.dll"
    ]) {
      checkExecutable(join(modules, "sharp/build/Release", file), arch, win7);
    }

    for (const file of [
      "ort.node.min.js",
      "ort-wasm-simd.wasm",
      "ort-wasm.wasm"
    ]) {
      if (!existsSync(join(modules, "onnxruntime-web/dist", file))) {
        throw new Error(`Windows 7 ${arch} 安装包缺少 ${file}`);
      }
    }

    return;
  }

  // x64 也必须包含 WASM 的入口、加载脚本和模型执行引擎，三者缺一不可。
  for (const file of [
    "ort.node.min.mjs",
    "ort-wasm-simd-threaded.mjs",
    "ort-wasm-simd-threaded.wasm"
  ]) {
    if (!existsSync(join(modules, "onnxruntime-web/dist", file))) {
      throw new Error(`Windows ${arch} 安装包缺少 ${file}`);
    }
  }

  const sharp = join(modules, `@img/sharp-win32-${arch}/lib`);

  const vips = readdirSync(sharp).find(file => {
    return (/^libvips-cpp-.*\.dll$/).test(file);
  });

  if (!vips) {
    throw new Error(`Windows ${arch} 安装包缺少 libvips-cpp DLL`);
  }

  checkExecutable(join(sharp, `sharp-win32-${arch}.node`), arch, win7);
  checkExecutable(join(sharp, "libvips-42.dll"), arch, win7);
  checkExecutable(join(sharp, vips), arch, win7);

  if (arch === "x64") {
    const native = join(modules, "onnxruntime-node/bin/napi-v6/win32/x64");

    checkExecutable(join(native, "onnxruntime_binding.node"), arch, win7);
    checkExecutable(join(native, "onnxruntime.dll"), arch, win7);
  }
}
