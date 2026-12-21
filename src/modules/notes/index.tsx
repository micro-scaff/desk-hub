import {
  useLayoutEffect,
  useRef,
  useState
} from "react";
import type {
  JSX
} from "react";

import {
  Plus,
  Search
} from "lucide-react";

import {
  NoteCard,
  NoteEmpty
} from "./components";
import {
  useNotes
} from "./hooks";
import noteExcerpt from "./utils/noteExcerpt";
import styles from "./notes.module.css";

export default function Notes(): JSX.Element {
  const {
    items, message, ready, busy, run, retry
  } = useNotes();

  const [
    query,
    setQuery
  ] = useState("");

  const searchRef = useRef<HTMLInputElement>(null);

  const createRef = useRef<HTMLButtonElement>(null);

  const gridRef = useRef<HTMLDivElement>(null);

  const deletedRef = useRef<number | null>(null);

  const keyword = query.trim().toLowerCase();

  const filtered = items.
      map(item => {
        return {
          item,
          text: noteExcerpt(item.text, keyword)
        };
      }).
      filter(card => {
        return card.text;
      }).
      toSorted((a, b) => {
        return b.item.modified - a.item.modified;
      });

  // IPC 可能先推送列表、再完成删除。按钮恢复可用后，把焦点留在相邻便签。
  useLayoutEffect(() => {
    const index = deletedRef.current;

    if (busy || index === null) {
      return;
    }

    deletedRef.current = null;

    if (document.activeElement === document.body) {
      const cards = gridRef.current?.children;

      const neighbor = cards?.[index] ?? cards?.[index - 1];

      (neighbor?.querySelector("button") ?? searchRef.current ?? createRef.current)?.focus();
    }
  }, [
    busy,
    items
  ]);

  const create = (
    <button
      ref={createRef}
      className="btn primary"
      disabled={busy}
      onClick={() => {
        void run(async () => {
          await window.deskHub.notes.open();
          setQuery("");
          gridRef.current?.scrollTo(0, 0);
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

        {ready && (items.length > 0 || query) && (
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
                  gridRef.current?.scrollTo(0, 0);
                }} />
            </label>

            {create}
          </>
        )}
      </header>

      {message && (
        <p role="alert">
          {message}

          {!ready && (
            <button
              className="btn"
              onClick={retry}>
              重新加载
            </button>
          )}
        </p>
      )}

      {!ready && !message && (
        <p
          className={styles.pending}
          role="status">
          正在加载便签…
        </p>
      )}

      {ready && filtered.length === 0 && (
        <NoteEmpty
          searching={Boolean(query)}
          clear={() => {
            setQuery("");
            searchRef.current?.focus();
          }}>
          {create}
        </NoteEmpty>
      )}

      {filtered.length > 0 && (
        <div
          ref={gridRef}
          className={styles.grid}
          aria-busy={busy}>
          {filtered.map(({
            item, text
          }, index) => {
            return (
              <NoteCard
                key={item.id}
                item={item}
                text={text}
                busy={busy}
                keyword={keyword}
                open={() => {
                  void run(() => {
                    return window.deskHub.notes.open(item.id);
                  });
                }}
                remove={() => {
                  void run(() => {
                    deletedRef.current = index;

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
