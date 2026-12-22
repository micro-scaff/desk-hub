import type {
  JSX,
  ReactNode
} from "react";

import {
  Download
} from "lucide-react";

import t from "@/i18";
import {
  ImageWorkspace
} from "@/shared/components";

import type {
  usePdfJob
} from "../../hooks";
import type {
  TPdfAction
} from "../../types";
import FileQueue from "../FileQueue/FileQueue";
import OptionsPanel from "../OptionsPanel/OptionsPanel";
import PagePreview from "../PagePreview/PagePreview";

interface IPdfProps {
  active: boolean;
  job: ReturnType<typeof usePdfJob>;
  title: string;
  hint: string;
  action: string;
  convert: TPdfAction;
  optionsTitle?: string;
  disabled?: boolean;
  icon?: ReactNode;
  sidebar?: boolean;
  ocr?: boolean;
  preview?: ReactNode;
  children?: ReactNode;
}

export default function PdfWorkspace({
  active, job, title, hint, action, convert, optionsTitle, disabled, icon, sidebar = true, ocr, preview, children
}: IPdfProps): JSX.Element {
  const [
    first
  ] = job.items;

  return (
    <ImageWorkspace
      title={title}
      sidebar={sidebar}
      status={(
        <span role="status">
          {job.message || t("common:localProcessing")}
        </span>
      )}
      error={job.error}
      action={job.busy ? (
        <button
          className="btn"
          onClick={job.stop}>
          {t("common:cancel")}
        </button>
      ) : (
        <button
          className="btn primary"
          disabled={!first || disabled}
          onClick={() => {
            return job.run(convert);
          }}>
          {icon ?? <Download />}
          {action}
        </button>
      )}>
      <FileQueue
        active={active}
        job={job}>
        {job.input === "pdf" && first && (preview ?? (
          <PagePreview
            key={first.id}
            item={first} />
        ))}
      </FileQueue>

      <OptionsPanel
        job={job}
        title={optionsTitle}
        hint={hint}
        ocr={ocr}>
        {children}
      </OptionsPanel>
    </ImageWorkspace>
  );
}
