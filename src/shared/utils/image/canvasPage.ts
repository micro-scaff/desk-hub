import canvasBytes from "./canvasBytes";

/**
 * 按指定的物理尺寸创建单页 PDF，便于按实际大小打印。
 * @param canvas 排版完成的画布，编码为 JPEG 后铺满页面。
 * @param widthMm 页面宽度，单位为毫米。
 * @param heightMm 页面高度，单位为毫米。
 * @returns 按毫米尺寸换算纸张大小的 PDF 字节。
 */
export default async function canvasPage(canvas: HTMLCanvasElement, widthMm: number, heightMm: number): Promise<Uint8Array> {
  const {
    PDFDocument: PdfDocument
  } = await import("pdf-lib");

  const document = await PdfDocument.create();

  const width = widthMm * 72 / 25.4;

  const height = heightMm * 72 / 25.4;

  const page = document.addPage([
    width,
    height
  ]);

  const photo = await document.embedJpg(await canvasBytes(canvas, "jpg"));

  page.drawImage(photo, {
    x: 0,
    y: 0,
    width,
    height
  });

  return document.save();
}
