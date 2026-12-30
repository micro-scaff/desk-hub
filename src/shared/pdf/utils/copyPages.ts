import {
  PDFDocument
} from "pdf-lib";

/**
 * 按用户指定的顺序复制 PDF 页面，保留原页面的矢量内容。
 * @param source 已打开的源 PDF 文档。
 * @param pages 从一开始的源页码，顺序决定新文档的页面排列。
 * @returns 仅包含所选页面的新 PDF 字节。
 */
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
