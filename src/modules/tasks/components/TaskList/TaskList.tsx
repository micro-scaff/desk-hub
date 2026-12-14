import {
  useEffect,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Pencil,
  Trash2,
  Clock3
} from "lucide-react";

import type {
  ITask
} from "../../types";
import styles from "./TaskList.module.css";

interface IListProps {
  items: ITask[];
  busy: boolean;
  edit: (item: ITask) => void;
  toggle: (item: ITask) => void;
  remove: (item: ITask) => void;
}

export default function TaskList({
  items, busy, edit, toggle, remove
}: IListProps): JSX.Element {
  const [
    removing,
    setRemoving
  ] = useState<string>();

  const [
    now,
    setNow
  ] = useState(Date.now);

  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 15_000);

    return () => {
      return clearInterval(timer);
    };
  }, []);

  return (
    <ul className={styles.list}>
      {items.map(item => {
        return (
          <li key={item.id}>
            <label>
              <input
                type="checkbox"
                disabled={busy}
                checked={item.done}
                onChange={() => {
                  return toggle(item);
                }} />

              <span>
                {item.title}
              </span>
            </label>

            {item.due && (
              <time data-late={!item.done && Date.parse(item.due) < now}>
                <Clock3 size={14} />
                {item.due.replace("T", " ")}
              </time>
            )}

            <button
              disabled={busy}
              onClick={() => {
                return edit(item);
              }}
              aria-label="编辑待办">
              <Pencil size={16} />
            </button>

            {removing === item.id ? (
              <>
                <button
                  disabled={busy}
                  onClick={() => {
                    return setRemoving(undefined);
                  }}>
                  取消
                </button>

                <button
                  disabled={busy}
                  onClick={() => {
                    remove(item);
                    setRemoving(undefined);
                  }}>
                  确认删除
                </button>
              </>
            ) : (
              <button
                disabled={busy}
                onClick={() => {
                  return setRemoving(item.id);
                }}
                aria-label="删除待办">
                <Trash2 size={16} />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
