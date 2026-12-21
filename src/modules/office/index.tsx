import type {
  JSX
} from "react";

import {
  Download
} from "lucide-react";

import {
  ImageWorkspace
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";

import {
  DocumentFiles,
  OfficeOptions
} from "./components";
import {
  useOfficeEngine,
  useOfficeJob
} from "./hooks";
import type {
  TOfficeMode
} from "./types";

interface IOfficeProps {
  active: boolean;
  mode: TOfficeMode;
}

export default function OfficeTool({
  active, mode
}: IOfficeProps): JSX.Element {
  const job = useOfficeJob(mode);

  const engine = useOfficeEngine(active);

  const label = mode === "word-pdf" ? "导出 PDF" : "导出图片";

  return (
    <ImageWorkspace
      title={toolNames[mode]}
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
        ppt={mode === "ppt-images"}
        ready={Boolean(engine?.ready)}
        job={job} />

      <OfficeOptions
        detail={engine?.detail ?? "正在检测 LibreOffice…"}
        mode={mode}
        job={job} />
    </ImageWorkspace>
  );
}
