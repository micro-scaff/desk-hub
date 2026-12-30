import {
  useState
} from "react";

import t from "@/i18";
import {
  Segments
} from "@/shared/components";
import {
  PagePreview,
  PdfWorkspace
} from "@/shared/pdf/components";
import {
  usePdfJob
} from "@/shared/pdf/hooks";

import splitFile from "./services/splitFile";

/**
 * 展示 PDF 拆分预览并选择保存方式。
 * @param props 页面状态。
 * @param props.active 当前是否显示此工具。
 * @returns PDF 拆分页面。
 */
export default function PdfSplit({
  active
}: { active: boolean }): React.JSX.Element {
  const saveModes = [
    {
      value: "zip",
      label: t("pdf-split:packageEachPageInZIP")
    },
    {
      value: "pdf",
      label: t("pdf-split:mergeIntoPDF")
    }
  ];

  const job = usePdfJob();

  const [
    individual,
    setIndividual
  ] = useState(true);

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("tools:pdf-split")}
      preview={job.items[0] && (
        <PagePreview
          key={job.items[0].id}
          item={job.items[0]}
          rotation={job} />
      )}
      hint={t("pdf-split:packagePagesIndividuallyOrExtractPagesInA")}
      action={t("pdf-split:splitAndSave")}
      convert={task => {
        return splitFile(job.items[0], job.options.range, individual, task);
      }}>
      <Segments
        label={t("pdf-split:saveMode")}
        disabled={job.busy}
        value={individual ? "zip" : "pdf"}
        options={saveModes}
        onChange={value => {
          setIndividual(value === "zip");
          job.reset();
        }} />
    </PdfWorkspace>
  );
}
