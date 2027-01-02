/**
 * 合并同一图片工具连续提交的请求，只保留最新的待处理图片。
 */
import {
  ipcMain
} from "electron";

import validateImage from "@/platform/images/validateImage";

type TResult = string | Uint8Array;

interface IRequest {
  resolve: (value: TResult) => void;
  reject: (error: Error) => void;
  bytes: Uint8Array;
}

/**
 * 每个通道串行推理，按工具分别合并等待中的请求，避免换图中断 PDF 扫描。
 * @param channel 工具对应的图像处理通道。
 * @param processImage 将图片字节交给模型处理的异步函数。
 * @returns {void} 无返回值。
 */
export default function registerChannel(channel: string, processImage: (bytes: Uint8Array) => Promise<TResult>): void {
  let running = false;

  const pending = new Map<"pdf" | "image", IRequest>();

  /**
   * 处理当前图片，无论成功或失败都按来源排队的先后继续执行。
   * @param request 当前图片及其回调。
   * @returns 当前处理结束后完成的任务。
   */
  async function start(request: IRequest): Promise<void> {
    running = true;

    try {
      request.resolve(await processImage(request.bytes));
    } catch (error) {
      request.reject(error instanceof Error ? error : new Error("图像处理失败。"));
    } finally {
      running = false;
      const [
        next
      ] = pending;

      if (next) {
        const [
          source,
          queued
        ] = next;

        pending.delete(source);
        void start(queued);
      }
    }
  }

  ipcMain.handle(channel, (_event, bytes: Uint8Array, source?: unknown) => {
    validateImage(bytes);

    return new Promise<TResult>((resolve, reject) => {
      const request = {
        bytes,
        resolve,
        reject
      };

      if (running) {
        const key = channel === "ocr:recognize" && source === "pdf" ? "pdf" : "image";

        pending.get(key)?.reject(new Error("已切换到更新的图片。"));
        pending.set(key, request);
      } else {
        void start(request);
      }
    });
  });
}
