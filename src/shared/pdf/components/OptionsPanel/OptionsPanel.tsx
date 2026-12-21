import type {
  JSX,
  ReactNode
} from "react";

import {
  SlidersHorizontal
} from "lucide-react";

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
  title = "处理选项", hint, ocr, job, children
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
          <span>页码范围</span>

          <input
            aria-label="页码范围"
            type="text"
            disabled={busy}
            value={options.range}
            placeholder="全部页，例如 1-3, 5"
            onChange={event => {
              return edit({
                range: event.target.value
              });
            }} />
        </label>
      ) : (
        <strong role="status">
          {`已添加 ${items.length} 个文件，共 ${total} 页`}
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

          <span>强制使用本地 OCR</span>
        </label>
      )}

      {children}
    </aside>
  );
}
