import renderPage from "./renderPage";

/**
 * 按需加载 PDF 解析器，生成单页预览并在完成或取消时释放页面。
 * @param file PDF 文件。
 * @param number 从 1 开始的页码。
 * @param signal 页面切换或预览关闭时触发的取消信号。
 * @returns 预览画布。
 */
export default async function previewPage(file: File, number: number, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const {
    default: withPdf
  } = await import("./withPdf");

  return withPdf(file, signal, async pdf => {
    const page = await pdf.getPage(number);

    try {
      signal.throwIfAborted();

      return await renderPage(page, 1200);
    } finally {
      page.cleanup();
    }
  });
}
