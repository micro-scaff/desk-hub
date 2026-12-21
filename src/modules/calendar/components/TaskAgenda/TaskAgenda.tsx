import {
  useState
} from "react";

import {
  Check,
  ChevronDown
} from "lucide-react";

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
      aria-label="当日待办">
      <h3>
        当日待办
        {due && (
          <span
            className={styles.counts}
            role="status"
            aria-atomic="true">
            <span className={styles.pending}>
              {`待完成 ${due.pending}`}
            </span>

            <span className={styles.done}>
              {`已完成 ${due.done}`}
            </span>
          </span>
        )}
      </h3>

      {tasks.message && (
        <div
          className={styles.error}
          role="alert">
          {tasks.retry ? "待办读取失败" : "待办保存失败，未更改状态"}

          {tasks.retry && (
            <button
              type="button"
              className="btn"
              onClick={tasks.retry}>
              重试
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
                    aria-label={`${task.title}，${time} 截止`}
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
                      aria-label={`${open ? "收起" : "查看"}待办描述 ${task.title}`}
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
                    title="截止时间">
                    {time}
                  </time>
                </div>

                {open && task.description && (
                  <MarkdownPreview
                    text={task.description}
                    label="待办描述" />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
