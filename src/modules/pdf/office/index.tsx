import t from "@/i18";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  fileName
} from "@/shared/pdf/utils";

import {
  usePdfOperation
} from "../hooks";
import {
  readSelection
} from "../services";
import type {
  IPdfPage
} from "../types";
import tableLayout from "./utils/tableLayout";

/**
 * 读取所选页面的文字，按需加载对应格式的生成器。
 * @param props 文档队列、页面状态和导出格式。
 * @returns 带选页和文字识别选项的转换页面。
 */
export default function OfficeExport(props: IPdfPage & { format: "word" | "excel" }): React.JSX.Element {
  const {
    active, documents, format
  } = props;

  const job = usePdfOperation(documents);

  const word = format === "word";

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t(word ? "pdf:wordTitle" : "pdf:excelTitle")}
      hint={t(word ? "pdf:createEditableDOCXParagraphsInReadingOrderComplex" : "pdf:eachPageBecomesAWorksheetColumnsAreInferred")}
      action={t(word ? "pdf:exportWord" : "pdf:exportExcel")}
      ocr
      convert={async task => {
        const [
          item
        ] = job.items;

        const pages = await readSelection(item, job.options, task, word ? undefined : tableLayout);

        const {
          default: write
        } = word ? await import("./services/writeWord") : await import("./services/writeExcel");

        task.signal.throwIfAborted();

        return {
          bytes: await write(pages),
          name: `${fileName(item.file)}.${word ? "docx" : "xlsx"}`
        };
      }} />
  );
}
