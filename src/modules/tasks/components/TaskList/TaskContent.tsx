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

/**
 * 显示单项待办的完成状态、标题和描述摘要。
 * @param props 当前待办、交互状态及操作。
 * @param props.item 要显示的待办。
 * @param props.busy 是否正在读写任务列表。
 * @param props.editing 当前待办是否正在编辑。
 * @param props.toggle 切换完成状态。
 * @param props.preview 打开描述预览。
 * @returns 列表行中的待办正文。
 */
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
