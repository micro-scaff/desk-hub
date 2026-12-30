import type {
  PDFPageProxy
} from "pdfjs-dist";

/**
 * 按页面比例渲染 PDF，兼顾长边像素限制和最大放大倍数。
 * @param page PDF.js 打开的源页面。
 * @param edge 输出画布长边的最大像素数。
 * @param maxScale 相对于原始视口的最大缩放倍数，默认最多放大三倍。
 * @returns 完成渲染的单页画布。
 */
export default async function renderPage(page: PDFPageProxy, edge: number, maxScale = 3): Promise<HTMLCanvasElement> {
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
    await page.render({
      canvas,
      viewport
    }).promise;
  } catch (error) {
    canvas.width = 0;

    throw error;
  }

  return canvas;
}
