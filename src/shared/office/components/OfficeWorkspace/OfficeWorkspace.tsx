import type {
  JSX
} from "react";

import {
  Download
} from "lucide-react";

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

export default function OfficeWorkspace({
  active, title, source, hint, output
}: IOfficeProps): JSX.Element {
  const job = useOfficeJob(source, output);

  const engine = useOfficeEngine(active);

  const label = output.kind === "pdf" ? "导出 PDF" : "导出图片";

  return (
    <ImageWorkspace
      title={title}
      sidebar
      status={(
        <span role="status">
          {job.progress || "本地处理"}
        </span>
      )}
      error={job.error}
      action={job.busy ? (
        <button
          className="btn"
          onClick={job.cancel}>
          取消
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
        ppt={source === "PPT"}
        ready={Boolean(engine?.ready)}
        job={job} />

      <OfficeOptions
        detail={engine?.detail ?? "正在检测 LibreOffice…"}
        images={output.kind === "images"}
        hint={hint}
        job={job} />
    </ImageWorkspace>
  );
}
