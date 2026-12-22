import t from "@/i18";
import {
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  usePdfJob
} from "@/shared/pdf/hooks";

import mergeFiles from "./services/mergeFiles";

export default function PdfMerge({
  active
}: { active: boolean }): React.JSX.Element {
  const job = usePdfJob("pdfs");

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("tools:pdf-merge")}
      optionsTitle={t("pdf-merge:mergeOrder")}
      hint={t("pdf-merge:useTheArrowsToReorderMergingSourceFiles")}
      action={t("pdf-merge:mergeAndSave")}
      disabled={job.items.length < 2}
      convert={task => {
        return mergeFiles(job.items, task);
      }} />
  );
}
