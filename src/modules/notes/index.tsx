import {
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Plus,
  Trash2,
  Pin,
  StickyNote
} from "lucide-react";

import {
  describeError
} from "@/shared/utils/image";

import {
  tones
} from "./utils";
import {
  useNotes
} from "./hooks";
import styles from "./notes.module.css";

export default function Notes(): JSX.Element {
  const {
    items, message, setMessage
  } = useNotes();

  const [
    query,
    setQuery
  ] = useState("");

  const [
    removing,
    setRemoving
  ] = useState<string>();

  const api = window.deskHub;

  function run(job: Promise<void>): void {
    setMessage("");
    setRemoving(undefined);
    void job.catch(error => {
      return setMessage(describeError(error));
    });
  }

  const filtered = items.
      filter(note => {
        return note.text.toLowerCase().includes(query.trim().toLowerCase());
      }).
      toSorted((a, b) => {
        return b.modified - a.modified;
      });

  return (
    <section className={styles.page}>
      <header>
        <h1>桌面便签</h1>

        <input
          type="search"
          placeholder="查找便签"
          aria-label="查找便签"
          value={query}
          onChange={event => {
            return setQuery(event.target.value);
          }} />

        <button
          className="btn primary"
          onClick={() => {
            setQuery("");
            run(api.notes.open());
          }}>
          <Plus />
          新建便签
        </button>
      </header>

      {message && (
        <p role="alert">
          {message}
        </p>
      )}

      {filtered.length === 0 && (
        <div className={styles.empty}>
          <StickyNote size={42} />

          <p>
            {items.length > 0 ? "没有匹配的便签" : "新建一张便签，放在桌面随时记录"}
          </p>
        </div>
      )}

      <div className={styles.grid}>
        {filtered.map(item => {
          return (
            <article
              key={item.id}
              style={{
                background: tones[item.tone]
              }}>
              <button
                className={styles.paper}
                title="在桌面打开"
                onClick={() => {
                  return run(api.notes.open(item.id));
                }}>
                {item.text || "空白便签"}
              </button>

              <footer>
                {item.pinned && <Pin size={14} />}

                <time>
                  {new Date(item.modified).toLocaleDateString("zh-CN")}
                </time>

                {removing === item.id ? (
                  <>
                    <button
                      onClick={() => {
                        return setRemoving(undefined);
                      }}>
                      取消
                    </button>

                    <button
                      onClick={() => {
                        return run(api.notes.remove(item.id));
                      }}>
                      确认删除
                    </button>
                  </>
                ) : (
                  <button
                    aria-label="删除便签"
                    onClick={() => {
                      return setRemoving(item.id);
                    }}>
                    <Trash2 size={16} />
                  </button>
                )}
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}
