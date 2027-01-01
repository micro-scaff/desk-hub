/** 组合待办表单、搜索筛选和随时间更新的列表。 */
import {
  useRef,
  useState
} from "react";

import {
  CalendarDays
} from "lucide-react";

import t from "@/i18";
import type ITask from "@/shared/contracts/tasks/ITask";

import {
  TaskEmpty,
  TaskFilters,
  TaskList,
  TaskForm
} from "./components";
import {
  useTaskEditor,
  useTasks,
  useTaskTime
} from "./hooks";
import useTaskView from "./hooks/useTaskView";
import styles from "./tasks.module.css";

/**
 * 按状态和关键词筛选待办，支持快速新增、编辑和删除。
 * @param props 工具页显示状态。
 * @param props.active 待办页面是否可见。
 * @returns 待办事项页面。
 */
export default function Tasks(props: { active?: boolean } = {}): React.JSX.Element {
  const [
    filter,
    setFilter
  ] = useState("全部");

  const [
    query,
    setQuery
  ] = useState("");

  const now = useTaskTime(props.active);

  const searchRef = useRef<HTMLInputElement>(null);

  const {
    items, busy, message, retry, save, remove
  } = useTasks();

  const {
    current, newFormKey, preview, edit, finish
  } = useTaskEditor(items, busy);

  const keyword = query.trim().toLowerCase();

  const {
    total, done, visible, dateLabel
  } = useTaskView(items, keyword, filter);

  async function submit(next: ITask): Promise<void> {
    const ok = await save(next);

    if (!ok) {
      return;
    }

    finish(next.id);

    if (!current) {
      setQuery("");

      if (filter === "已完成") {
        setFilter("全部");
      }
    }
  }

  return (
    <section className={styles.root}>
      <header className={styles.header}>
        <h1>
          {t("tasks:tasks")}
        </h1>

        {busy && !message && (
          <span
            role="status"
            className={styles.pending}>
            {t("tasks:processingTasks")}
          </span>
        )}

        <span>
          <CalendarDays
            size={16}
            aria-hidden />

          {dateLabel.format(now)}
        </span>
      </header>

      {/* 编辑已有事项时保留新增表单和未提交的内容。 */}
      <div
        className={styles.draft}
        hidden={Boolean(current)}>
        <TaskForm
          key={newFormKey}
          now={now}
          busy={busy}
          save={submit} />
      </div>

      {current && (
        <TaskForm
          item={current}
          preview={preview}
          now={now}
          busy={busy}
          save={submit}
          cancel={() => {
            finish(current.id);
          }} />
      )}

      {message && (
        <p
          role="alert"
          className={styles.alert}>
          {message}

          {retry && (
            <button
              className="btn"
              onClick={retry}>
              {t("tasks:reload")}
            </button>
          )}
        </p>
      )}

      <div className={styles.panel}>
        <TaskFilters
          filter={filter}
          query={query}
          searchRef={searchRef}
          total={total}
          done={done}
          setFilter={setFilter}
          setQuery={setQuery} />

        {visible.length > 0 ? (
          <TaskList
            items={visible}
            now={now}
            busy={busy}
            editing={current?.id}
            edit={edit}
            toggle={item => {
              return save({
                ...item,
                done: !item.done
              });
            }}
            remove={remove} />
        ) : !busy && (
          <TaskEmpty
            filter={filter}
            searching={Boolean(keyword)}
            otherMatches={total}
            clear={() => {
              if (total > 0) {
                setFilter("全部");
              } else {
                setQuery("");
              }

              searchRef.current?.focus();
            }} />
        )}
      </div>
    </section>
  );
}
