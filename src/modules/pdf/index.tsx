import type {
  JSX
} from "react";

import {
  Download,
  ScanText
} from "lucide-react";

import {
  ImageWorkspace
} from "@/shared/components";
import {
  toolNames
} from "@/shared/contracts/tools";

import {
  FileQueue,
  OptionsPanel,
  PagePreview
} from "./components";
import {
  usePdfJob
} from "./hooks";
import type {
  TPdfMode
} from "./types";
import {
  actions
} from "./utils";

interface IPdfProps {
  mode: TPdfMode;
  active: boolean;
}

export default function Pdf({
  mode, active
}: IPdfProps): JSX.Element {
  const job = usePdfJob(mode);

  const [
    first
  ] = job.items;

  const single = mode !== "pdf-merge" && mode !== "images-pdf";

  return (
    <ImageWorkspace
      title={toolNames[mode]}
      sidebar={mode !== "pdf-text"}
      status={(
        <span role="status">
          {job.message || "本地处理"}
        </span>
      )}
      error={job.error}
      action={job.busy ? (
        <button
          className="btn"
          onClick={job.stop}>
          取消
        </button>
      ) : (
        <button
          className="btn primary"
          disabled={!job.enabled}
          onClick={job.run}>
          {mode === "pdf-text" ? <ScanText /> : <Download />}
          {actions[mode]}
        </button>
      )}>
      <FileQueue
        mode={mode}
        active={active}
        job={job}>
        {single && first && (
          <PagePreview
            key={first.id}
            active={active}
            watermark={mode === "pdf-watermark"}
            job={job} />
        )}
      </FileQueue>

      <OptionsPanel
        mode={mode}
        job={job} />
    </ImageWorkspace>
  );
}
