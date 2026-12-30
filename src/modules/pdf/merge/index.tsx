import t from "@/i18";
import {
  PdfWorkspace
} from "@/shared/pdf/components";

import type {
  IPdfPage
} from "../types";
import {
  usePdfOperation
} from "../hooks";
import mergeFiles from "./services/mergeFiles";

/**
 * 显示 PDF 文件合并工作区。
 * @param props 页面状态。
 * @param props.active 是否位于前台。
 * @param props.documents 各项操作共享的文件队列。
 * @returns 文件合并页面。
 */
export default function PdfMerge({
  active, documents
}: IPdfPage): React.JSX.Element {
  const job = usePdfOperation(documents, "pdfs");

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("pdf:mergeTitle")}
      optionsTitle={t("pdf:mergeOrder")}
      hint={t("pdf:useTheArrowsToReorderMergingSourceFiles")}
      action={t("pdf:mergeAndSave")}
      disabled={job.items.length < 2}
      convert={task => {
        return mergeFiles(job.items, task);
      }} />
  );
}
