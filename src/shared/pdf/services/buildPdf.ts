import {
  PDFDocument
} from "pdf-lib";

import type {
  IOfficeTask
} from "@/shared/office/types";

import type {
  IQueueItem
} from "../types";

type TAppend = (pdf: PDFDocument, item: IQueueItem) => Promise<void>;

/**
 * 合并 PDF 和图片排版均按队列顺序追加页面，单次只解析一个文件。
 * @param items 待处理文件。
 * @param task 进度和取消信号。
 * @param append 向目标文档追加页面的操作。
 * @returns 合并后的 PDF 字节。
 */
export default async function buildPdf(items: IQueueItem[], task: IOfficeTask, append: TAppend): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();

  for (const [
    index,
    item
  ] of items.entries()) {
    task.signal.throwIfAborted();
    task.progress(`正在处理第 ${index + 1} / ${items.length} 个文件`);

    // eslint-disable-next-line no-await-in-loop -- 逐份写入以保留队列顺序。
    await append(pdf, item);
  }

  task.signal.throwIfAborted();

  return pdf.save();
}
