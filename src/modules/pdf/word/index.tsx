import t from "@/i18";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  readSelection
} from "@/shared/pdf/services";
import {
  fileName
} from "@/shared/pdf/utils";

import {
  usePdfOperation
} from "../hooks";
import type {
  IPdfPage
} from "../types";

/**
 * 显示 PDF Word 转换工作区。
 * @param props 页面状态。
 * @param props.active 是否位于前台。
 * @param props.documents 各项操作共享的文件队列。
 * @returns Word 转换页面。
 */
export default function PdfWord({
  active, documents
}: IPdfPage): React.JSX.Element {
  const job = usePdfOperation(documents);

  const {
    items, options
  } = job;

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("pdf:wordTitle")}
      hint={t("pdf:createEditableDOCXParagraphsInReadingOrderComplex")}
      action={t("pdf:exportWord")}
      ocr
      convert={async task => {
        const pages = await readSelection(items[0], options, task);

        const {
          default: writeWord
        } = await import("./services/writeWord");

        task.signal.throwIfAborted();

        return {
          bytes: await writeWord(pages),
          name: `${fileName(items[0].file)}.docx`
        };
      }} />
  );
}
