import type TCorners from "../types/TCorners";
import runScan from "../workers/runScan";

/**
 * 在长边不超过 640 像素的缩略图上检测纸张边界。
 * @param file 待扫描的原图。
 * @param signal 结束当前识别任务的取消信号。
 * @returns 相对原图的归一化四角，无法可靠识别时返回空值。
 */
export default function detectPaper(file: Blob, signal: AbortSignal): Promise<TCorners | null> {
  return runScan(file, signal, 640, null);
}
