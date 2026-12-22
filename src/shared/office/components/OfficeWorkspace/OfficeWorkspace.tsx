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

export default function OfficeWorkspace({
  active, title, source, hint, output
}: IOfficeProps): JSX.Element {
  const job = useOfficeJob(source, output);

  const engine = useOfficeEngine(active);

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
        ppt={source === "PPT"}
        ready={Boolean(engine?.ready)}
        job={job} />

      <OfficeOptions
        detail={engine?.detail ?? t("common:checkingLibreOffice")}
        images={output.kind === "images"}
        hint={hint}
        job={job} />
    </ImageWorkspace>
  );
}
