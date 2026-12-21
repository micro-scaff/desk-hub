import {
  existsSync
} from "node:fs";
import {
  join
} from "node:path";

// 从最终应用目录核验加载入口和 WASM 文件，避免构建机的 node_modules 掩盖漏包。
export default function checkWasm(modules, platform, win7 = false) {
  const files = win7 ? [
    "ort.node.min.js",
    "ort-wasm-simd.wasm",
    "ort-wasm.wasm"
  ] : [
    "ort.node.min.mjs",
    "ort-wasm-simd-threaded.mjs",
    "ort-wasm-simd-threaded.wasm"
  ];

  for (const file of files) {
    if (!existsSync(join(modules, "onnxruntime-web/dist", file))) {
      throw new Error(`${platform} 安装包缺少 ${file}`);
    }
  }
}
