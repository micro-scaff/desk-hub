import type {
  JSX
} from "react";

import {
  Check
} from "lucide-react";

import t from "@/i18";
import markdownSummary from "@/shared/markdown/utils/markdownSummary";

import type {
  ITask
} from "../../types";
import styles from "./TaskContent.module.css";

interface IProps {
  item: ITask;
  busy: boolean;
  editing: boolean;
  toggle: (item: ITask) => void;
  preview: () => void;
}

export default function TaskContent({
  item, busy, editing, toggle, preview
}: IProps): JSX.Element {
  return (
    <div className={styles.content}>
      <label>
        <input
          type="checkbox"
          aria-disabled={busy}
          checked={item.done}
          onChange={() => {
            if (!busy) {
              toggle(item);
            }
          }} />

        <Check
          size={14}
          strokeWidth={3}
          aria-hidden />

        <span>
          {item.title}
        </span>
      </label>

      {item.description?.trim() && (
        <button
          type="button"
          data-preview
          title={t("tasks:viewDescription")}
          aria-label={t("tasks:viewTaskDescription", {
            value1: String(item.title)
          })}
          disabled={busy || editing}
          onClick={preview}>
          {markdownSummary(item.description)}
        </button>
      )}
    </div>
  );
}
