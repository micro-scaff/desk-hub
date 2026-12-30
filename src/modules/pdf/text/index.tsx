import {
  ScanText
} from "lucide-react";

import t from "@/i18";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  readSelection
} from "@/shared/pdf/services";

import type {
  IPdfPage
} from "../types";
import {
  usePdfOperation,
  useDocumentState
} from "../hooks";
import {
  TextResult
} from "./components";

/**
 * 显示 PDF 文字提取工作区。
 * @param props 页面状态。
 * @param props.active 是否位于前台。
 * @param props.documents 各项操作共享的文件队列。
 * @returns 文字提取页面。
 */
export default function PdfText({
  active, documents
}: IPdfPage): React.JSX.Element {
  const [
    text,
    setText
  ] = useDocumentState(documents, "");

  const job = usePdfOperation(documents, "pdf", () => {
    setText("");
  });

  const {
    items, options
  } = job;

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("pdf:textTitle")}
      hint={t("pdf:pagesWithoutATextLayerUseLocalOCR")}
      action={t("pdf:extractText")}
      icon={<ScanText />}
      sidebar={false}
      ocr
      convert={async task => {
        const pages = await readSelection(items[0], options, task);

        task.signal.throwIfAborted();
        const result = pages.map(page => {
          return page.rows.map(row => {
            return row.join("\t");
          }).join("\n");
        }).join("\n\n");

        if (result.trim()) {
          window.deskHub.toolCompleted();
        }

        setText(result);
        task.progress(t("pdf:extracted"));

        return undefined;
      }}>
      <TextResult
        key={items[0]?.id}
        documents={documents}
        text={text}
        setText={setText} />
    </PdfWorkspace>
  );
}
