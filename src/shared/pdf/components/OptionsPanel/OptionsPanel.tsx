import type {
  JSX,
  ReactNode
} from "react";

import {
  SlidersHorizontal
} from "lucide-react";

import t from "@/i18";

import type {
  TPdfJob
} from "../../types";
import styles from "./OptionsPanel.module.css";

interface IOptionsProps {
  title?: string;
  hint: string;
  ocr?: boolean;
  children?: ReactNode;
  job: TPdfJob;
}

/**
 * 单份 PDF 显示页码与识别选项，多文件操作显示总页数。
 * @param props 当前文件、操作说明和扩展选项。
 * @returns 操作选项面板。
 */
export default function OptionsPanel(props: IOptionsProps): JSX.Element {
  const {
    title = t("common:processingOptions"), hint, ocr, job, children
  } = props;

  const {
    items, busy
  } = job;

  let total = 0;

  for (const item of items) {
    total += item.pages;
  }

  return (
    <aside className={styles.panel}>
      <h2>
        <SlidersHorizontal
          size={16}
          aria-hidden />

        {title}
      </h2>

      <p>
        {hint}
      </p>

      {job.input === "pdf" ? (
        <label className={styles.field}>
          <span>
            {t("common:pageRange")}
          </span>

          <input
            aria-label={t("common:pageRange")}
            type="text"
            disabled={busy || items.length === 0}
            value={job.options.range}
            placeholder={t("common:allPagesEG135")}
            onChange={event => {
              return job.edit({
                range: event.target.value
              });
            }} />
        </label>
      ) : (
        <strong role="status">
          {t("common:addedFilesPagesTotal", {
            value1: String(items.length),
            value2: String(total)
          })}
        </strong>
      )}

      {ocr && job.input === "pdf" && (
        <label className={styles.check}>
          <input
            type="checkbox"
            disabled={busy || items.length === 0}
            checked={job.options.scan}
            onChange={event => {
              return job.edit({
                scan: event.target.checked
              });
            }} />

          <span>
            {t("common:forceLocalOCR")}
          </span>
        </label>
      )}

      {children}
    </aside>
  );
}
