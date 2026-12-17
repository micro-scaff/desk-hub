import {
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Plus,
  Search,
  SearchX,
  StickyNote
} from "lucide-react";

import {
  describeError
} from "@/shared/utils/image";

import {
  NoteCard
} from "./components";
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
    busy,
    setBusy
  ] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);

  const keyword = query.trim().toLowerCase();

  const filtered = items.
      filter(note => {
        return note.text.toLowerCase().includes(keyword);
      }).
      toSorted((a, b) => {
        return b.modified - a.modified;
      });

  async function run(job: () => Promise<void>): Promise<void> {
    if (busy) {
      return;
    }

    setMessage("");
    setBusy(true);

    try {
      await job();
    } catch (error) {
      setMessage(describeError(error));
    } finally {
      setBusy(false);
    }
  }

  const create = (
    <button
      className="btn primary"
      disabled={busy}
      onClick={() => {
        void run(async () => {
          await window.deskHub.notes.open();
          setQuery("");
        });
      }}>
      <Plus aria-hidden />
      新建便签
    </button>
  );

  return (
    <section className={styles.page}>
      <header>
        <h1>桌面便签</h1>

        {(items.length > 0 || query) && (
          <>
            <span role="status">
              {`${keyword ? "找到" : "共"} ${filtered.length} 张`}
            </span>

            <label className={styles.search}>
              <Search
                size={16}
                aria-hidden />

              <input
                ref={searchRef}
                type="search"
                placeholder="搜索便签"
                aria-label="搜索便签"
                value={query}
                onChange={event => {
                  setQuery(event.target.value);
                }} />
            </label>

            {create}
          </>
        )}
      </header>

      {message && (
        <p role="alert">
          {message}
        </p>
      )}

      {filtered.length === 0 ? (
        <div className={styles.empty}>
          {query ? (
            <>
              <SearchX
                size={40}
                strokeWidth={1.5}
                aria-hidden />

              <h2>没有匹配的便签</h2>

              <button
                className="btn"
                onClick={() => {
                  setQuery("");
                  searchRef.current?.focus();
                }}>
                清除搜索
              </button>
            </>
          ) : (
            <>
              <div className={styles.graphic}>
                <StickyNote
                  size={52}
                  strokeWidth={1.4}
                  aria-hidden />
              </div>

              <h2>还没有便签</h2>
              <p>把灵感或备忘写在桌面上，随时查看和编辑。</p>
              {create}
            </>
          )}
        </div>
      ) : (
        <div className={styles.grid}>
          {filtered.map(item => {
            return (
              <NoteCard
                key={item.id}
                item={item}
                busy={busy}
                open={() => {
                  void run(() => {
                    return window.deskHub.notes.open(item.id);
                  });
                }}
                remove={() => {
                  void run(() => {
                    return window.deskHub.notes.remove(item.id);
                  });
                }} />
            );
          })}
        </div>
      )}
    </section>
  );
}
