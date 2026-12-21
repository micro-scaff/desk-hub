import {
  toolNames
} from "@/shared/contracts/tools";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  usePdfJob
} from "@/shared/pdf/hooks";
import {
  readSelection
} from "@/shared/pdf/services";
import {
  fileName
} from "@/shared/pdf/utils";

import tableLayout from "./utils/tableLayout";

export default function PdfExcel({
  active
}: { active: boolean }): React.JSX.Element {
  const job = usePdfJob();

  const {
    items, options
  } = job;

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={toolNames["pdf-excel"]}
      hint="每页生成一张工作表。按文字间距推断列，扫描页按识别出的空白分列，请核对复杂表格。"
      action="导出 Excel"
      ocr
      convert={async task => {
        const pages = await readSelection(items[0], options, task, tableLayout);

        const {
          default: writeExcel
        } = await import("./services/writeExcel");

        task.signal.throwIfAborted();

        return {
          bytes: await writeExcel(pages),
          name: `${fileName(items[0].file)}.xlsx`
        };
      }} />
  );
}
