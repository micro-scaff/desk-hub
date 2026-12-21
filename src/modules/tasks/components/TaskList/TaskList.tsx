import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Check,
  Clock3,
  Pencil,
  Trash2
} from "lucide-react";

import type {
  ITask
} from "../../types";
import {
  formatDeadline
} from "../../utils";
import styles from "./TaskList.module.css";

interface IListProps {
  items: ITask[];
  now: number;
  busy: boolean;
  editing?: string;
  edit: (id: string) => void;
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

export default function TaskList({
  items, now, busy, editing, edit, toggle, remove
}: IListProps): JSX.Element {
  const [
    removing,
    setRemoving
  ] = useState<string>();

  return (
    <ul
      className={styles.list}
      aria-label="待办列表">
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

            {selected ? <span className={styles.editing}>正在编辑</span> : (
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
                      aria-label={`确认删除待办：${item.title}`}
                      aria-disabled={busy}
                      onClick={async () => {
                        if (!busy && await remove(item)) {
                          setRemoving(undefined);
                        }
                      }}>
                      确认删除
                    </button>

                    <button
                      disabled={busy}
                      title="取消删除 (Esc)"
                      onClick={() => {
                        setRemoving(undefined);
                      }}>
                      取消
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      disabled={busy || Boolean(editing)}
                      onClick={() => {
                        edit(item.id);
                      }}
                      title="编辑待办"
                      aria-label={`编辑待办：${item.title}`}>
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
                      title="删除待办"
                      aria-label={`删除待办：${item.title}`}>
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
