import renderPage from "./renderPage";

/** 按需加载 PDF 解析器，图片转 PDF 和合并页面不需要启动预览进程。 */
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
