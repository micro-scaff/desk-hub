import {
  useState
} from "react";

import {
  Check,
  ChevronDown
} from "lucide-react";

import t from "@/i18";
import MarkdownPreview from "@/shared/markdown/components/MarkdownPreview/MarkdownPreview";

import type {
  ICalendarTasks,
  ITaskDay
} from "../../types";
import styles from "./TaskAgenda.module.css";

interface IProps {
  tasks: ICalendarTasks;
  due?: ITaskDay;
}

export default function TaskAgenda({
  tasks, due
}: IProps): React.JSX.Element {
  const [
    expanded,
    setExpanded
  ] = useState<string>();

  return (
    <section
      className={styles.section}
      aria-label={t("calendar:tasksForTheDay")}>
      <h3>
        {t("calendar:tasksForTheDay")}

        {due && (
          <span
            className={styles.counts}
            role="status"
            aria-atomic="true">
            <span className={styles.pending}>
              {t("calendar:pending2", {
                value1: String(due.pending)
              })}
            </span>

            <span className={styles.done}>
              {t("calendar:completed2", {
                value1: String(due.done)
              })}
            </span>
          </span>
        )}
      </h3>

      {tasks.message && (
        <div
          className={styles.error}
          role="alert">
          {t((tasks.retry) ? "calendar:couldNotLoadTasks" : "calendar:couldNotSaveTaskStatusUnchanged")}

          {tasks.retry && (
            <button
              type="button"
              className="btn"
              onClick={tasks.retry}>
              {t("calendar:retry")}
            </button>
          )}
        </div>
      )}

      {due && (
        <ul aria-busy={tasks.busy}>
          {due.items.map(({
            task, time
          }) => {
            const open = expanded === task.id;

            const action = task.done ? "标为待完成" : "标为已完成";

            return (
              <li
                key={task.id}
                data-done={task.done}>
                <div className={styles.row}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={task.done}
                    aria-label={t("calendar:due", {
                      value1: String(task.title),
                      value2: String(time)
                    })}
                    aria-disabled={tasks.busy}
                    title={action}
                    className={styles.toggle}
                    onClick={() => {
                      if (!tasks.busy) {
                        void tasks.toggle(task);
                      }
                    }}>
                    <span>
                      {task.done && (
                        <Check
                          size={13}
                          strokeWidth={3}
                          aria-hidden />
                      )}
                    </span>
                  </button>

                  {task.description?.trim() ? (
                    <button
                      className={styles.title}
                      type="button"
                      aria-label={t("calendar:taskDescription", {
                        value1: (open ? "收起" : "查看"),
                        value2: String(task.title)
                      })}
                      aria-expanded={open}
                      onClick={() => {
                        setExpanded(open ? undefined : task.id);
                      }}>
                      <span>
                        {task.title}
                      </span>

                      <ChevronDown
                        size={13}
                        aria-hidden />
                    </button>
                  ) : (
                    <span className={styles.title}>
                      <span>
                        {task.title}
                      </span>
                    </span>
                  )}

                  <time
                    dateTime={task.due}
                    title={t("calendar:dueTime")}>
                    {time}
                  </time>
                </div>

                {open && task.description && (
                  <MarkdownPreview
                    text={task.description}
                    label={t("calendar:taskDescription2")} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
