import {
  buildPdf,
  loadPdf
} from "@/shared/pdf/services";
import type {
  IFileResult,
  IQueueItem,
  IRunContext
} from "@/shared/pdf/types";
import {
  fileName
} from "@/shared/pdf/utils";

/** 直接复制原始页，保留文字和矢量内容。 */
export default async function mergeFiles(items: IQueueItem[], task: IRunContext): Promise<IFileResult> {
  const bytes = await buildPdf(items, task, async (pdf, file, item) => {
    const source = await loadPdf(file, item.pageTurns);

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
