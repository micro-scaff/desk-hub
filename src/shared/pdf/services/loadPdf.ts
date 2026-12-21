import {
  PDFDocument
} from "pdf-lib";

/** 编辑加密文件前需要用户先行解密，避免产生无法打开的导出文件。 */
export default async function loadPdf(file: File): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(await file.arrayBuffer(), {
      updateMetadata: false
    });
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
