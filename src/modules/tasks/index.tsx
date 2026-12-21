import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  CalendarDays
} from "lucide-react";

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
import {
  sortTasks
} from "./utils";
import type {
  ITask
} from "./types";
import styles from "./tasks.module.css";

const dateLabel = new Intl.DateTimeFormat("zh-CN", {
  month: "long",
  day: "numeric",
  weekday: "long"
});

export default function Tasks(): JSX.Element {
  const [
    filter,
    setFilter
  ] = useState("全部");

  const [
    query,
    setQuery
  ] = useState("");

  const now = useTaskTime();

  const searchRef = useRef<HTMLInputElement>(null);

  const {
    items, busy, message, retry, save, remove
  } = useTasks();

  const {
    current, edit, finish
  } = useTaskEditor(items);

  const keyword = query.trim().toLowerCase();

  const matches = items.filter(item => {
    return item.title.toLowerCase().includes(keyword);
  });

  const done = matches.filter(item => {
    return item.done;
  }).length;

  const visible = sortTasks(matches.filter(item => {
    return filter === "全部" || filter === (item.done ? "已完成" : "待完成");
  }));

  async function submit(next: ITask): Promise<boolean> {
    const ok = await save(next);

    if (!ok) {
      return false;
    }

    finish(next.id);

    if (!current) {
      setQuery("");

      if (filter === "已完成") {
        setFilter("全部");
      }
    }

    return true;
  }

  return (
    <section className={styles.root}>
      <header className={styles.header}>
        <h1>待办事项</h1>

        {busy && !message && (
          <span
            role="status"
            className={styles.pending}>
            正在处理待办…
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
      <div hidden={Boolean(current)}>
        <TaskForm
          now={now}
          busy={busy}
          save={submit} />
      </div>

      {current && (
        <TaskForm
          item={current}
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
              重新加载
            </button>
          )}
        </p>
      )}

      <div className={styles.panel}>
        <TaskFilters
          filter={filter}
          query={query}
          searchRef={searchRef}
          total={matches.length}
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
            otherMatches={matches.length}
            clear={() => {
              if (matches.length > 0) {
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
