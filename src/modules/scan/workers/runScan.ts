import type IScanOptions from "../types/IScanOptions";
import type TCorners from "../types/TCorners";

function runScan(file: Blob, signal: AbortSignal, edge: number, options: null): Promise<TCorners | null>;
function runScan(file: Blob, signal: AbortSignal, edge: number, options: IScanOptions): Promise<ImageBitmap>;

/** 每个任务独立运行，切换图片或拖动参数时可立即释放上一份位图和计算资源。 */
async function runScan(file: Blob, signal: AbortSignal, edge: number, options: IScanOptions | null): Promise<TCorners | ImageBitmap | null> {
  signal.throwIfAborted();
  const worker = new Worker(new URL("scanWorker.ts", import.meta.url), {
    type: "module"
  });

  const lifetime = new AbortController();

  try {
    return await new Promise<TCorners | ImageBitmap | null>((resolve, reject) => {
      const abort = (): void => {
        reject(signal.reason);
      };

      signal.addEventListener("abort", abort, {
        once: true,
        signal: lifetime.signal
      });

      worker.addEventListener("message", ({
        data
      }) => {
        if (data.error) {
          reject(new Error(data.error));
        } else {
          resolve(data.result);
        }
      });

      const failed = (): void => {
        reject(new Error("扫描处理失败，请缩小图片后重试。"));
      };

      worker.addEventListener("error", failed);
      worker.addEventListener("messageerror", failed);
      worker.postMessage({
        file,
        edge,
        options
      });
    });
  } finally {
    lifetime.abort();
    worker.terminate();
  }
}

export default runScan;
