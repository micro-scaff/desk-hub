import canvasBytes from "./canvasBytes";

/** 按毫米指定 PDF 纸张大小，打印选择实际大小时不会使用 PNG 默认的分辨率。 */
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
