import t from "@/i18";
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
      title={t("tools:pdf-excel")}
      hint={t("pdf-excel:eachPageBecomesAWorksheetColumnsAreInferred")}
      action={t("pdf-excel:exportExcel")}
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
