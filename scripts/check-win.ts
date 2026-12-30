import * as builder from "electron-builder";

import {
  closeSync,
  openSync,
  readSync,
  readdirSync
} from "node:fs";
import {
  join
} from "node:path";

import checkWasm from "./check-wasm.ts";

interface IExecutableInfo {
  arch: "ia32" | "x64" | "arm64";
  needsNewerWindows: boolean;
}

/**
 * 从 PE 头读取实际目标平台，避免依据文件名误判架构。
 * @param file 可执行文件、原生模块或 DLL 的路径。
 * @returns 处理器架构及最低版本是否高于 Windows 7。
 */
export function executableInfo(file: string): IExecutableInfo {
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
    function needsNewerWindows(offset: number): boolean {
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

/**
 * 校验二进制文件是否支持安装包的目标平台。
 * @param file 待检查的文件路径。
 * @param arch 预期的处理器架构。
 * @param win7 是否要求兼容 Windows 7。
 * @throws 文件格式错误、架构不匹配或最低系统版本过高时抛出。
 * @returns {void} 无返回值。
 */
export function checkExecutable(file: string, arch: string, win7?: boolean): void {
  const info = executableInfo(file);

  if (info.arch !== arch) {
    throw new Error(`${file} 不是 Windows ${arch} 可执行文件`);
  }

  if (win7 && info.needsNewerWindows) {
    throw new Error(`${file} 不兼容 Windows 7 ${arch}`);
  }
}

/**
 * 检查 Windows 实际解包目录，防止 npm 跳过可选依赖后生成无法启动的安装包。
 * @param context electron-builder 完成应用打包后的上下文。
 * @throws 缺少必要文件或发现不兼容的二进制文件时抛出。
 * @returns {void} 无返回值。
 */
export default function checkWindowsPackage(context: builder.AfterPackContext): void {
  if (context.electronPlatformName !== "win32") {
    return;
  }

  const arch = builder.Arch[context.arch];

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

    checkWasm(modules, `Windows 7 ${arch}`, true);

    return;
  }

  checkWasm(modules, `Windows ${arch}`);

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
