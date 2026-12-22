import type {
  JSX,
  ReactNode
} from "react";

import {
  SlidersHorizontal
} from "lucide-react";

import t from "@/i18";

import type {
  usePdfJob
} from "../../hooks";
import styles from "./OptionsPanel.module.css";

interface IOptionsProps {
  title?: string;
  hint: string;
  ocr?: boolean;
  children?: ReactNode;
  job: ReturnType<typeof usePdfJob>;
}

export default function OptionsPanel({
  title = t("common:processingOptions"), hint, ocr, job, children
}: IOptionsProps): JSX.Element {
  const {
    items, options, busy, edit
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
            disabled={busy}
            value={options.range}
            placeholder={t("common:allPagesEG135")}
            onChange={event => {
              return edit({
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

      {ocr && (
        <label className={styles.check}>
          <input
            type="checkbox"
            disabled={busy}
            checked={options.scan}
            onChange={event => {
              return edit({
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
