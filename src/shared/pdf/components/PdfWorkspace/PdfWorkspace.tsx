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
  TPdfJob,
  TPdfAction
} from "../../types";
import FileQueue from "../FileQueue/FileQueue";
import OptionsPanel from "../OptionsPanel/OptionsPanel";
import PagePreview from "../PagePreview/PagePreview";

interface IPdfProps {
  active: boolean;
  job: TPdfJob;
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

/**
 * 组合文件、选项和执行按钮，在同一任务中运行转换和保存。
 * @param props 工作区状态、操作说明与转换方法。
 * @returns PDF 操作页面。
 */
export default function PdfWorkspace(props: IPdfProps): JSX.Element {
  const {
    active, job, title, hint, action, convert, optionsTitle, disabled, icon, sidebar = true, ocr, preview, children
  } = props;

  const [
    first
  ] = job.items;

  function run(): Promise<void> {
    return job.perform(async task => {
      task.progress(t("common:reading"));
      const output = await convert(task);

      task.signal.throwIfAborted();

      if (output) {
        const saved = await window.deskHub.saveFile(output.bytes, output.name);

        task.progress(saved ? t("common:saved") : "");
      }
    });
  }

  return (
    <ImageWorkspace
      title={title}
      sidebar={sidebar}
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
          disabled={!first || disabled}
          onClick={run}>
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
            active={active}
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
