import {
  validateSource
} from "@/shared/utils/image";

import type {
  IQueueItem
} from "../types";
import loadPdf from "./loadPdf";

/** 逐个检查页数，不保留解析后的大对象，失败时沿用之前的文件队列。 */
export default async function queueItems(files: File[], images: boolean, signal?: AbortSignal): Promise<IQueueItem[]> {
  signal?.throwIfAborted();
  const result: IQueueItem[] = [];

  for (const file of files) {
    if (images) {
      validateSource(file);
    }

    if (!images && !(/\.pdf$/i).test(file.name) && file.type !== "application/pdf") {
      throw new Error("请选择 PDF 文件。");
    }

    // eslint-disable-next-line no-await-in-loop -- 顺序读取，控制同时占用的内存。
    const pdf = images ? undefined : await loadPdf(file);

    signal?.throwIfAborted();
    const pages = pdf?.getPageCount() ?? 1;

    if (!pages) {
      throw new Error(`「${file.name}」没有可用页面。`);
    }

    result.push({
      file,
      pages,
      id: crypto.randomUUID()
    });
  }

  return result;
}
