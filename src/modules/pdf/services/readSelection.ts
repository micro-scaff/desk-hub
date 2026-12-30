import type {
  IOfficeTask
} from "@/shared/office/types";
import {
  pageNumbers
} from "@/shared/pdf/utils";
import type {
  IPdfOptions,
  IQueueItem
} from "@/shared/pdf/types";

import type {
  ITextLayout,
  ITextPage
} from "../types";

/**
 * 提取文字和生成办公文档共用逐页识别，按需加载 PDF.js。
 * @param item 当前文档。
 * @param options 页码范围和扫描选项。
 * @param task 进度和取消信号。
 * @param layout 表格列的还原策略。
 * @returns 所选页面的文本行。
 */
export default async function readSelection(item: IQueueItem, options: IPdfOptions, task: IOfficeTask, layout?: ITextLayout): Promise<ITextPage[]> {
  const pages = pageNumbers(options.range, item.pages);

  const {
    default: readPages
  } = await import("./readPages");

  const text = await readPages(item.file, pages, options.scan, task, layout);

  task.signal.throwIfAborted();
  task.progress("正在整理文字…");

  return text;
}
