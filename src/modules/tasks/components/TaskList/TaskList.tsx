import {
  useState
} from "react";

import {
  Clock3,
  Pencil,
  Trash2
} from "lucide-react";

import t from "@/i18";

import type {
  ITask
} from "../../types";
import {
  formatDeadline
} from "../../utils";
import TaskContent from "./TaskContent";
import styles from "./TaskList.module.css";

interface IListProps {
  items: ITask[];
  now: number;
  busy: boolean;
  editing?: string;
  edit: (id: string, preview?: boolean) => void;
  toggle: (item: ITask) => void;
  remove: (item: ITask) => Promise<boolean>;
}

// 删除或按状态筛选时，正在操作的行可能退出列表。只在焦点仍在这一行时接管它。
function trackFocus(row: HTMLLIElement | null): (() => void) | undefined {
  if (!row) {
    return;
  }

  return () => {
    if (!row.contains(document.activeElement)) {
      return;
    }

    const neighbor = row.nextElementSibling ?? row.previousElementSibling;

    const next = neighbor?.querySelector("input")
      ?? document.querySelector<HTMLInputElement>("#task-edit-title")
      ?? document.querySelector<HTMLInputElement>("#task-new-title");

    next?.focus();
  };
}

/**
 * 展示筛选后的待办、截止状态和操作入口。
 * @param props 待办列表、编辑状态及操作。
 * @param props.items 按显示顺序排列的待办。
 * @param props.now 用于判断过期的当前毫秒时间戳。
 * @param props.busy 是否正在读写待办。
 * @param props.editing 当前编辑的待办编号。
 * @param props.edit 打开待办编辑或预览。
 * @param props.toggle 切换完成状态。
 * @param props.remove 确认删除后移除待办。
 * @returns 待办条目列表。
 */
export default function TaskList({
  items, now, busy, editing, edit, toggle, remove
}: IListProps): React.JSX.Element {
  const [
    removing,
    setRemoving
  ] = useState<string>();

  return (
    <ul
      className={styles.list}
      aria-label={t("tasks:taskList")}>
      {items.map(item => {
        const late = !item.done && Date.parse(item.due) <= now;

        const due = formatDeadline(item.due, now);

        const selected = editing === item.id;

        return (
          <li
            key={item.id}
            ref={trackFocus}
            id={`task-${item.id}`}
            data-editing={selected}>
            <TaskContent
              item={item}
              busy={busy}
              editing={Boolean(editing)}
              toggle={toggle}
              preview={() => {
                edit(item.id, true);
              }} />

            {item.due && (
              <time
                dateTime={item.due}
                title={item.due.replace("T", " ")}
                data-late={late}
                data-today={!item.done && due.startsWith("今天")}>
                <Clock3
                  size={14}
                  aria-hidden />

                {late && "已逾期 · "}
                {due}
              </time>
            )}

            {selected ? (
              <span className={styles.editing}>
                {t("tasks:editing")}
              </span>
            ) : (
              <div
                className={styles.actions}
                data-confirming={removing === item.id}
                onBlur={event => {
                  if (!event.currentTarget.contains(event.relatedTarget)) {
                    setRemoving(undefined);
                  }
                }}
                onKeyDown={event => {
                  if (busy || event.key !== "Escape" || removing !== item.id) {
                    return;
                  }

                  event.currentTarget.querySelector<HTMLButtonElement>("button:last-child")?.focus();
                  setRemoving(undefined);
                }}>
                {removing === item.id ? (
                  <>
                    <button
                      className={styles.confirm}
                      aria-label={t("tasks:confirmDeleteTask", {
                        value1: String(item.title)
                      })}
                      aria-disabled={busy}
                      onClick={async () => {
                        if (!busy && await remove(item)) {
                          setRemoving(undefined);
                        }
                      }}>
                      {t("tasks:confirmDeletion")}
                    </button>

                    <button
                      disabled={busy}
                      title={t("tasks:cancelDeletionEsc")}
                      onClick={() => {
                        setRemoving(undefined);
                      }}>
                      {t("tasks:cancel")}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      disabled={busy || Boolean(editing)}
                      onClick={() => {
                        edit(item.id);
                      }}
                      data-edit
                      title={t("tasks:editTask")}
                      aria-label={t("tasks:editTask2", {
                        value1: String(item.title)
                      })}>
                      <Pencil
                        size={16}
                        aria-hidden />
                    </button>

                    <button
                      disabled={busy}
                      className={styles.delete}
                      onClick={() => {
                        setRemoving(item.id);
                      }}
                      title={t("tasks:deleteTask")}
                      aria-label={t("tasks:deleteTask2", {
                        value1: String(item.title)
                      })}>
                      <Trash2
                        size={16}
                        aria-hidden />
                    </button>
                  </>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
