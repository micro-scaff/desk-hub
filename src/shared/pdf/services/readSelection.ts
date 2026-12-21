import {
  pageNumbers
} from "../utils";
import type {
  IPdfOptions,
  ITextLayout,
  IQueueItem,
  IRunContext,
  ITextPage
} from "../types";

/** 提取文字和生成办公文档共用逐页识别，按需加载 PDF.js。 */
export default async function readSelection(item: IQueueItem, options: IPdfOptions, task: IRunContext, layout?: ITextLayout): Promise<ITextPage[]> {
  const pages = pageNumbers(options.range, item.pages);

  const {
    default: readPages
  } = await import("./readPages");

  const text = await readPages(item.file, pages, options.scan, task, layout);

  task.signal.throwIfAborted();
  task.progress("正在整理文字…");

  return text;
}
