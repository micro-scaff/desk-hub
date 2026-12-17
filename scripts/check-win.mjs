import {
  Arch
} from "electron-builder";

import {
  existsSync,
  readdirSync
} from "node:fs";
import {
  join
} from "node:path";

// npm 可以静默跳过可选依赖。检查实际解包目录，避免生成启动即崩溃的安装包。
export default function checkWindowsPackage(context) {
  if (context.electronPlatformName !== "win32") {
    return;
  }

  const arch = Arch[context.arch];

  const modules = join(context.appOutDir, "resources", "app.asar.unpacked", "node_modules");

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
