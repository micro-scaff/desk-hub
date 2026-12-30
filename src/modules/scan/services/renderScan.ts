import {
  createSurface,
  getCanvasContext
} from "@/shared/utils/image";

import type IScanOptions from "../types/IScanOptions";
import runScan from "../workers/runScan";

/**
 * 在工作线程中生成扫描效果，将结果绘制到可预览或导出的画布。
 * @param file 待处理的原图。
 * @param options 该页的裁剪、增强和旋转参数。
 * @param signal 切换页面或取消导出时终止当前渲染。
 * @param maxEdge 限制处理图像长边的最大像素数，预览时可调小。
 * @returns 已按页面设置完成处理的扫描件画布。
 */
export default async function renderScan(file: Blob, options: IScanOptions, signal: AbortSignal, maxEdge = 16_384): Promise<HTMLCanvasElement> {
  const result = await runScan(file, signal, maxEdge, options);

  try {
    signal.throwIfAborted();
    const canvas = createSurface(result.width, result.height);

    getCanvasContext(canvas).drawImage(result, 0, 0);

    return canvas;
  } finally {
    result.close();
  }
}
