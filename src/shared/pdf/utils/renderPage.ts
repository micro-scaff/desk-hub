/**
 * 在指定尺寸范围内渲染单页 PDF，支持取消正在进行的绘制。
 */
import type {
  PDFPageProxy
} from "pdfjs-dist";

/**
 * 按页面比例渲染 PDF，兼顾长边像素限制和最大放大倍数。
 * @param page PDF.js 打开的源页面。
 * @param edge 输出画布长边的最大像素数。
 * @param maxScale 相对于原始视口的最大缩放倍数，默认最多放大三倍。
 * @param signal 可选的页面渲染取消信号。
 * @returns 完成渲染的单页画布。
 */
export default async function renderPage(page: PDFPageProxy, edge: number, maxScale = 3, signal?: AbortSignal): Promise<HTMLCanvasElement> {
  signal?.throwIfAborted();
  const size = page.getViewport({
    scale: 1
  });

  const scale = Math.min(maxScale, edge / Math.max(size.width, size.height));

  const viewport = page.getViewport({
    scale
  });

  const canvas = document.createElement("canvas");

  canvas.width = Math.min(edge, Math.ceil(viewport.width));
  canvas.height = Math.min(edge, Math.ceil(viewport.height));

  try {
    const task = page.render({
      canvas,
      viewport
    });

    /**
     * 在页面失效后通知 PDF.js 停止绘制。
     * @returns {void} 无返回值。
     */
    const cancel = (): void => {
      task.cancel();
    };

    signal?.addEventListener("abort", cancel);

    try {
      await task.promise;
      signal?.throwIfAborted();
    } finally {
      signal?.removeEventListener("abort", cancel);
    }
  } catch (error) {
    canvas.width = 0;
    signal?.throwIfAborted();

    throw error;
  }

  return canvas;
}
