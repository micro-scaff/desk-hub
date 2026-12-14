import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  ListChecks
} from "lucide-react";

import {
  TaskList,
  TaskForm
} from "./components";
import {
  useTasks
} from "./hooks";
import {
  sortTasks
} from "./utils";
import type {
  ITask
} from "./types";
import styles from "./tasks.module.css";

export default function Tasks(): JSX.Element {
  const [
    editing,
    setEditing
  ] = useState<ITask>();

  const [
    filter,
    setFilter
  ] = useState("全部");

  const {
    items, busy, message, write
  } = useTasks();

  const visible = sortTasks(items.filter(item => {
    return filter === "全部" || filter === (item.done ? "已完成" : "待完成");
  }));

  async function save(next: ITask): Promise<boolean> {
    const ok = await write(editing
      ? items.map(item => {
        return item.id === next.id ? next : item;
      })
      : [
        next,
        ...items
      ]);

    if (ok && !editing) {
      setFilter("全部");
    }

    return ok;
  }

  return (
    <section className={styles.root}>
      <h1>待办事项</h1>
      <p>可选填截止时间。DeskHub 运行期间通过系统通知提醒。</p>

      <TaskForm
        key={editing?.id ?? "create"}
        item={editing}
        busy={busy}
        save={save}
        cancel={() => {
          return setEditing(undefined);
        }} />

      {message && (
        <p role="alert">
          {message}
        </p>
      )}

      <nav>
        {[
          "全部",
          "待完成",
          "已完成"
        ].map(label => {
          return (
            <button
              key={label}
              aria-pressed={label === filter}
              onClick={() => {
                return setFilter(label);
              }}>
              {label}
            </button>
          );
        })}

        <span>
          {`共 ${visible.length} 项`}
        </span>
      </nav>

      <TaskList
        items={visible}
        busy={busy}
        edit={setEditing}
        toggle={async item => {
          const ok = await write(items.map(task => {
            return task.id === item.id ? {
              ...item,
              done: !item.done
            } : task;
          }));

          if (ok && editing?.id === item.id) {
            setEditing({
              ...editing,
              done: !item.done
            });
          }
        }}
        remove={async item => {
          const ok = await write(items.filter(task => {
            return task.id !== item.id;
          }));

          if (ok && editing?.id === item.id) {
            setEditing(undefined);
          }
        }} />

      {!busy && visible.length === 0 && (
        <div className={styles.empty}>
          <ListChecks size={40} />
          {filter === "已完成" ? "暂无已完成事项" : "当前没有待办事项"}
        </div>
      )}
    </section>
  );
}
