import {
  zipSync
} from "fflate";

import {
  loadPdf
} from "@/shared/pdf/services";
import type {
  IFileResult,
  IQueueItem,
  IRunContext
} from "@/shared/pdf/types";
import {
  fileName,
  pageNumbers,
  copyPages
} from "@/shared/pdf/utils";

/** 指定页可合成一份新文件，也可逐页生成 PDF、一次保存 ZIP。 */
export default async function splitFile(item: IQueueItem, range: string, individual: boolean, task: IRunContext): Promise<IFileResult> {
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
