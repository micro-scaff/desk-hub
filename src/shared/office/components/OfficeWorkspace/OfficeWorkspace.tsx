import type {
  JSX
} from "react";

import {
  Download
} from "lucide-react";

import t from "@/i18";
import {
  ImageWorkspace
} from "@/shared/components";

import DocumentFiles from "../DocumentFiles/DocumentFiles";
import OfficeOptions from "../OfficeOptions/OfficeOptions";
import {
  useOfficeEngine,
  useOfficeJob
} from "../../hooks";
import type {
  TOfficeSource,
  IOfficeOutput
} from "../../types";

interface IOfficeProps {
  active: boolean;
  title: string;
  source: TOfficeSource;
  hint: string;
  output: IOfficeOutput;
}

/**
 * 在同一工作区预览文档、设置页码并导出。
 * @param props 页面状态、文档类型及输出策略。
 * @param props.active 当前页面是否处于前台。
 * @param props.title 工具名称。
 * @param props.source 输入类型。
 * @param props.hint 针对当前格式的提示。
 * @param props.output 导出策略。
 * @returns 带文件队列和处理选项的文档工作区。
 */
export default function OfficeWorkspace({
  active, title, source, hint, output
}: IOfficeProps): JSX.Element {
  const job = useOfficeJob(source, output);

  const pdf = source === "PDF";

  const engine = useOfficeEngine(active && !pdf);

  const label = t(output.kind === "pdf" ? "common:exportPdf" : "common:exportImages");

  return (
    <ImageWorkspace
      title={title}
      sidebar
      status={(
        <span role="status">
          {job.progress || t("common:localProcessing")}
        </span>
      )}
      error={job.error}
      action={job.busy ? (
        <button
          className="btn"
          onClick={job.cancel}>
          {t("common:cancel")}
        </button>
      ) : (
        <button
          className="btn primary"
          disabled={!job.current}
          onClick={job.save}>
          <Download />
          {label}
        </button>
      )}>
      <DocumentFiles
        active={active}
        source={source}
        ready={pdf || Boolean(engine?.ready)}
        job={job} />

      <OfficeOptions
        detail={pdf ? undefined : engine?.detail ?? t("common:checkingLibreOffice")}
        images={output.kind === "images"}
        hint={hint}
        job={job} />
    </ImageWorkspace>
  );
}
