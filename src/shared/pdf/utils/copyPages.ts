import {
  PDFDocument
} from "pdf-lib";

/** 按用户输入的一基页码顺序生成新 PDF，保留原页面的矢量内容。 */
export default async function copyPages(source: PDFDocument, pages: number[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();

  const copied = await pdf.copyPages(source, pages.map(number => {
    return number - 1;
  }));

  for (const page of copied) {
    pdf.addPage(page);
  }

  return pdf.save();
}
