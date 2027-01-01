/**
 * 预览已打开的 PDF 或临时打开文件，始终在单页渲染后释放页面资源。
 */
import type {
  PDFDocumentProxy
} from "pdfjs-dist";

import renderPage from "./renderPage";

/**
 * 按需加载 PDF 解析器，生成单页预览并在完成或取消时释放页面。
 * @param file PDF 文件或预览期间复用的已打开文档。
 * @param number 从 1 开始的页码。
 * @param signal 页面切换或预览关闭时触发的取消信号。
 * @returns 预览画布。
 */
export default async function previewPage(file: File | PDFDocumentProxy, number: number, signal: AbortSignal): Promise<HTMLCanvasElement> {
  signal.throwIfAborted();

  if (!("getPage" in file)) {
    const {
      default: withPdf
    } = await import("./withPdf");

    return withPdf(file, signal, pdf => {
      return previewPage(pdf, number, signal);
    });
  }

  const page = await file.getPage(number);

  try {
    signal.throwIfAborted();

    return await renderPage(page, 1200, 3, signal);
  } finally {
    page.cleanup();
  }
}
