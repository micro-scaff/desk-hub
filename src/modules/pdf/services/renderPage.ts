import type {
  PDFPageProxy
} from "pdfjs-dist";

/** 统一使用受限的长边尺寸渲染预览和 OCR 输入。 */
export default async function renderPage(page: PDFPageProxy, edge: number): Promise<HTMLCanvasElement> {
  const size = page.getViewport({
    scale: 1
  });

  const scale = Math.min(3, edge / Math.max(size.width, size.height));

  const viewport = page.getViewport({
    scale
  });

  const canvas = document.createElement("canvas");

  canvas.width = Math.ceil(viewport.width);
  canvas.height = Math.ceil(viewport.height);

  await page.render({
    canvas,
    viewport
  }).promise;

  return canvas;
}
