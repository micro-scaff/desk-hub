import {
  existsSync
} from "node:fs";
import {
  join
} from "node:path";

/**
 * 从最终应用目录核验 ONNX 加载入口和 WASM 文件。
 * @param modules 安装包中解包后的依赖目录。
 * @param platform 报错时展示的目标平台。
 * @param win7 是否校验 Windows 7 专用版本。
 * @throws 缺少运行时文件时抛出。
 * @returns {void} 无返回值。
 */
export default function checkWasm(modules: string, platform: string, win7 = false): void {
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
