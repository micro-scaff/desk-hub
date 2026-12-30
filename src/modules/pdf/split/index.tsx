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

import type {
  IPdfPage
} from "../types";
import {
  usePdfOperation
} from "../hooks";
import splitFile from "./services/splitFile";

/**
 * 展示 PDF 拆分预览并选择保存方式。
 * @param props 页面状态。
 * @param props.active 当前是否显示此工具。
 * @param props.documents 各项操作共享的文件队列。
 * @returns PDF 拆分页面。
 */
export default function PdfSplit({
  active, documents
}: IPdfPage): React.JSX.Element {
  const saveModes = [
    {
      value: "zip",
      label: t("pdf:packageEachPageInZIP")
    },
    {
      value: "pdf",
      label: t("pdf:mergeIntoPDF")
    }
  ];

  const job = usePdfOperation(documents);

  const [
    individual,
    setIndividual
  ] = useState(true);

  return (
    <PdfWorkspace
      active={active}
      job={job}
      title={t("pdf:splitTitle")}
      preview={job.items[0] && (
        <PagePreview
          active={active}
          key={job.items[0].id}
          item={job.items[0]}
          rotation={job} />
      )}
      hint={t("pdf:packagePagesIndividuallyOrExtractPagesInA")}
      action={t("pdf:splitAndSave")}
      convert={task => {
        return splitFile(job.items[0], job.options.range, individual, task);
      }}>
      <Segments
        label={t("pdf:saveMode")}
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
