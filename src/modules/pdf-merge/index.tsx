import {
  toolNames
} from "@/shared/contracts/tools";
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
      title={toolNames["pdf-merge"]}
      optionsTitle="合并顺序"
      hint="用上下箭头调整合并顺序。合并后会保留源文件。"
      action="合并并保存"
      disabled={job.items.length < 2}
      convert={task => {
        return mergeFiles(job.items, task);
      }} />
  );
}
