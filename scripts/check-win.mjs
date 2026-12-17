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

// Windows 在启动 Electron 之前就会检查 PE 头中的架构和最低系统版本。
function checkWin7Executable(file, arch) {
  const fd = openSync(file, "r");

  try {
    const header = Buffer.alloc(80);

    // DOS 头 0x3C 处的 e_lfanew 指向 PE 签名。
    if (readSync(fd, header, 0, 64, 0) !== 64 || header.toString("ascii", 0, 2) !== "MZ" ||
        readSync(fd, header, 0, header.length, header.readUInt32LE(60)) !== header.length) {
      throw new Error(`Windows 可执行文件头不完整：${file}`);
    }

    const machine = arch === "ia32" ? 0x1_4C : 0x86_64;

    // PE32 和 PE32+ 在相同位置记录操作系统版本和子系统版本。Win7 的版本号为 6.1。
    function needsNewerWindows(offset) {
      const major = header.readUInt16LE(offset);

      return major > 6 || (major === 6 && header.readUInt16LE(offset + 2) > 1);
    }

    if (header.readUInt32LE(0) !== 0x45_50 || header.readUInt16LE(4) !== machine ||
        needsNewerWindows(64) || needsNewerWindows(72)) {
      throw new Error(`${file} 不兼容 Windows 7 ${arch}`);
    }
  } finally {
    closeSync(fd);
  }
}

// npm 可以静默跳过可选依赖。检查实际解包目录，避免生成启动即崩溃的安装包。
export default function checkWindowsPackage(context) {
  if (context.electronPlatformName !== "win32") {
    return;
  }

  const arch = Arch[context.arch];

  const modules = join(context.appOutDir, "resources", "app.asar.unpacked", "node_modules");

  if (context.packager.config.electronVersion?.startsWith("22.")) {
    checkWin7Executable(join(context.appOutDir, "DeskHub.exe"), arch);

    for (const file of [
      `sharp-win32-${arch}.node`,
      "libvips-42.dll",
      "libvips-cpp.dll",
      "libglib-2.0-0.dll",
      "libgobject-2.0-0.dll"
    ]) {
      checkWin7Executable(join(modules, "sharp/build/Release", file), arch);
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

  const sharp = `@img/sharp-win32-${arch}/lib`;

  const runtime = arch === "ia32"
    ? [
      "onnxruntime-web/dist/ort.node.min.mjs",
      "onnxruntime-web/dist/ort-wasm-simd-threaded.mjs",
      "onnxruntime-web/dist/ort-wasm-simd-threaded.wasm"
    ] : [
      "onnxruntime-node/bin/napi-v6/win32/x64/onnxruntime_binding.node",
      "onnxruntime-node/bin/napi-v6/win32/x64/onnxruntime.dll"
    ];

  for (const file of [
    `${sharp}/sharp-win32-${arch}.node`,
    `${sharp}/libvips-42.dll`,
    ...runtime
  ]) {
    if (!existsSync(join(modules, file))) {
      throw new Error(`Windows ${arch} 安装包缺少 ${file}`);
    }
  }

  if (readdirSync(join(modules, sharp)).every(file => {
    return !(/^libvips-cpp-.*\.dll$/).test(file);
  })) {
    throw new Error(`Windows ${arch} 安装包缺少 libvips-cpp DLL`);
  }
}
