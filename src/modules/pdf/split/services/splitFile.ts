import {
  zipSync
} from "fflate";

import type {
  IFileResult,
  IQueueItem
} from "@/shared/pdf/types";
import type {
  IOfficeTask
} from "@/shared/office/types";
import {
  fileName,
  pageNumbers,
  copyPages
} from "@/shared/pdf/utils";

import {
  loadPdf
} from "../../services";

/**
 * 将指定页合成一份新文件，或逐页拆分并打包。
 * @param item 当前文档。
 * @param range 指定页码及顺序。
 * @param individual 是否按页输出。
 * @param task 进度和取消信号。
 * @returns 选页 PDF 或压缩包。
 */
export default async function splitFile(item: IQueueItem, range: string, individual: boolean, task: IOfficeTask): Promise<IFileResult> {
  const pages = pageNumbers(range, item.pages);

  const source = await loadPdf(item.file, item.pageTurns);

  task.signal.throwIfAborted();
  const name = `${fileName(item.file)}-拆分`;

  if (!individual) {
    return {
      bytes: await copyPages(source, pages),
      name: `${name}.pdf`
    };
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
    entries[`第${String(number).padStart(digits, "0")}页.pdf`] = await copyPages(source, [
      number
    ]);
  }

  // PDF 中的图像和内容流已经压缩，避免重复压缩阻塞界面。
  return {
    bytes: zipSync(entries, {
      level: 0
    }),
    name: `${name}.zip`
  };
}
