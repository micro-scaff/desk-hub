import {
  zipSync
} from "fflate";
import {
  PDFDocument
} from "pdf-lib";

import type {
  IRunContext
} from "../types";

async function copy(source: PDFDocument, pages: number[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();

  const copied = await pdf.copyPages(source, pages.map(number => {
    return number - 1;
  }));

  for (const page of copied) {
    pdf.addPage(page);
  }

  return pdf.save();
}

/** 指定页可合成一份新文件，也可逐页生成 PDF、一次保存 ZIP。 */
export default async function splitFile(source: PDFDocument, pages: number[], individual: boolean, task: IRunContext): Promise<Uint8Array> {
  if (!individual) {
    return copy(source, pages);
  }

  const entries: Record<string, Uint8Array> = {};

  const digits = String(source.getPageCount()).length;

  for (const [
    index,
    number
  ] of pages.entries()) {
    task.signal.throwIfAborted();
    task.progress(`正在拆分 ${index + 1} / ${pages.length} 页`);

    // eslint-disable-next-line no-await-in-loop -- 逐页生成，避免同时构建整堆文档。
    entries[`第${String(number).padStart(digits, "0")}页.pdf`] = await copy(source, [
      number
    ]);
  }

  // PDF 中的图像和内容流已经压缩，避免重复压缩阻塞界面。
  return zipSync(entries, {
    level: 0
  });
}
