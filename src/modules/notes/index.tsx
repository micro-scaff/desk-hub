import * as React from "react";

import {
  Plus,
  Search
} from "lucide-react";

import t from "@/i18";

import {
  NoteCard,
  NoteEmpty
} from "./components";
import {
  useNotes
} from "./hooks";
import noteExcerpt from "./utils/noteExcerpt";
import styles from "./notes.module.css";

/**
 * 显示便签列表，按正文搜索并管理桌面便签。
 * @returns 便签管理页面。
 */
export default function Notes(): React.JSX.Element {
  const {
    items, message, ready, busy, run, retry
  } = useNotes();

  const [
    query,
    setQuery
  ] = React.useState("");

  const searchRef = React.useRef<HTMLInputElement>(null);

  const createRef = React.useRef<HTMLButtonElement>(null);

  const gridRef = React.useRef<HTMLDivElement>(null);

  const deletedRef = React.useRef<number | null>(null);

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
  React.useLayoutEffect(() => {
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
      {t("notes:newNote")}
    </button>
  );

  return (
    <section className={styles.page}>
      <header>
        <h1>
          {t("notes:stickyNotes")}
        </h1>

        {ready && (items.length > 0 || query) && (
          <>
            <span role="status">
              {t("notes:notes", {
                value1: (keyword ? "找到" : "共"),
                value2: String(filtered.length)
              })}
            </span>

            <label className={styles.search}>
              <Search
                size={16}
                aria-hidden />

              <input
                ref={searchRef}
                type="search"
                placeholder={t("notes:searchNotes")}
                aria-label={t("notes:searchNotes")}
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
              {t("notes:reload")}
            </button>
          )}
        </p>
      )}

      {!ready && !message && (
        <p
          className={styles.pending}
          role="status">
          {t("notes:loadingNotes")}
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
