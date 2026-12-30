import type IScanOptions from "../types/IScanOptions";
import type TCorners from "../types/TCorners";

/**
 * 启动独立工作线程检测纸张边界。
 * @param file 待识别的原图。
 * @param signal 中止识别并释放工作线程的信号。
 * @param edge 检测图像长边的最大像素数。
 * @param options 传入空值，仅执行边界识别。
 * @returns 归一化纸张四角，识别失败时返回空值。
 */
function runScan(file: Blob, signal: AbortSignal, edge: number, options: null): Promise<TCorners | null>;

/**
 * 启动独立工作线程裁剪、增强和旋转扫描页。
 * @param file 待处理的原图。
 * @param signal 中止渲染并释放工作线程的信号。
 * @param edge 渲染图像长边的最大像素数。
 * @param options 当前页的裁剪、增强和方向设置。
 * @returns 渲染好的位图，调用方用完后应将其关闭。
 */
function runScan(file: Blob, signal: AbortSignal, edge: number, options: IScanOptions): Promise<ImageBitmap>;

/**
 * 按任务创建独立工作线程，在完成、取消或出错后终止线程。
 * @param file 待扫描的原图。
 * @param signal 切换图片、调整参数或取消导出时触发的信号。
 * @param edge 处理图像长边的最大像素数。
 * @param options 传入空值检测边界，传入页面设置生成扫描位图。
 * @returns 检测到的四角、未识别到边界时的空值或渲染完成的位图。
 */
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
