import {
  degrees,
  PDFDocument
} from "pdf-lib";

/**
 * 读取可编辑的文档，仅在内存中的副本上叠加页面旋转。
 * @param file 原始 PDF 文件。
 * @param pageTurns 各源页追加的顺时针直角数。
 * @returns 保留文字和矢量内容的文档。
 */
export default async function loadPdf(file: File, pageTurns?: Record<number, number>): Promise<PDFDocument> {
  try {
    const pdf = await PDFDocument.load(await file.arrayBuffer(), {
      updateMetadata: false
    });

    const rotations = Object.entries(pageTurns ?? {});

    for (const [
      number,
      turns
    ] of rotations) {
      const page = pdf.getPage(Number(number) - 1);

      const angle = page.getRotation().angle + turns * 90;

      page.setRotation(degrees((angle % 360 + 360) % 360));
    }

    return pdf;
  } catch (error) {
    if (error instanceof Error && (/encrypt/i).test(error.message)) {
      throw new Error(`「${file.name}」已加密，请先解密再导入。`, {
        cause: error
      });
    }

    throw new Error(`无法打开「${file.name}」，请检查 PDF 文件是否完整。`, {
      cause: error
    });
  }
}
