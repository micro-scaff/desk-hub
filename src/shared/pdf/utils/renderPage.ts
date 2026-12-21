import type {
  PDFPageProxy
} from "pdfjs-dist";

/** 预览和 OCR 默认最多放大三倍，文档转图时可按指定的长边像素完整渲染。 */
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
