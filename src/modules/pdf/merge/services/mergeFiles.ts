import {
  buildPdf
} from "@/shared/pdf/services";
import type {
  IFileResult,
  IQueueItem
} from "@/shared/pdf/types";
import type {
  IOfficeTask
} from "@/shared/office/types";
import {
  fileName
} from "@/shared/pdf/utils";

import {
  loadPdf
} from "../../services";

/**
 * 直接复制原始页，保留文字和矢量内容。
 * @param items 排好顺序的文档。
 * @param task 进度和取消信号。
 * @returns 合并后的文件内容及名称。
 */
export default async function mergeFiles(items: IQueueItem[], task: IOfficeTask): Promise<IFileResult> {
  const bytes = await buildPdf(items, task, async (pdf, item) => {
    const source = await loadPdf(item.file, item.pageTurns);

    const copied = await pdf.copyPages(source, source.getPageIndices());

    for (const page of copied) {
      pdf.addPage(page);
    }
  });

  return {
    bytes,
    name: `${fileName(items[0].file)}-合并.pdf`
  };
}
