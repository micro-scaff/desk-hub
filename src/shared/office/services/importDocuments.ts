import t from "@/i18";
import {
  describeError
} from "@/shared/utils/image";

import type {
  IOfficeItem,
  IOfficeTask,
  TOfficeSource
} from "../types";
import openDocument from "./openDocument";

/**
 * 按添加顺序读取文档。单份失败不影响其他文件，取消后保留已加入队列的文档。
 * @param files 本批输入文件。
 * @param source 工具接受的源格式。
 * @param task 进度回调与取消信号。
 * @param accept 接收成功的文档并标记是否为本批第一份。
 * @returns 失败摘要，全部正常时返回空字符串。
 */
export default async function importDocuments(
    files: File[], source: TOfficeSource, task: IOfficeTask,
    accept: (item: IOfficeItem, first: boolean) => void
): Promise<string> {
  const issues: string[] = [];

  let added = 0;

  for (const [
    index,
    file
  ] of files.entries()) {
    task.signal.throwIfAborted();
    task.progress(t(source === "PDF" ? "common:readingPdf" : "common:layingOutDocument", {
      index: index + 1,
      total: files.length
    }));

    let item: IOfficeItem;

    try {
      // eslint-disable-next-line no-await-in-loop -- 每次只保留一份文档的解析资源。
      item = await openDocument(file, source, task.signal);
    } catch (error) {
      task.signal.throwIfAborted();
      issues.push(`「${file.name}」${describeError(error)}`);

      continue;
    }

    task.signal.throwIfAborted();
    accept(item, added === 0);
    added++;
  }

  task.progress(added ? t("common:documentsAdded", {
    total: added
  }) : "");

  return issues.length > 1 ? t("common:documentImportsFailed", {
    total: issues.length,
    reason: issues[0]
  }) : issues[0] ?? "";
}
