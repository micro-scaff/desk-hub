import type TCorners from "../types/TCorners";
import runScan from "../workers/runScan";

/** 仅对缩略图做检测，低置信度时返回 null，让用户手动框选。 */
export default function detectPaper(file: Blob, signal: AbortSignal): Promise<TCorners | null> {
  return runScan(file, signal, 640, null);
}
