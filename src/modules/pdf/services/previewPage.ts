/** 按需加载 PDF 解析器，图片转 PDF 和合并页面不需要启动预览进程。 */
export default async function previewPage(file: File, number: number, signal: AbortSignal): Promise<HTMLCanvasElement> {
  const {
    default: withPdf
  } = await import("./withPdf");

  const {
    default: renderPage
  } = await import("./renderPage");

  return withPdf(file, signal, async pdf => {
    return renderPage(await pdf.getPage(number), 1200);
  });
}
