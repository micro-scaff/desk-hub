import {
  useState
} from "react";
import {
  createPortal
} from "react-dom";

import {
  CircleAlert,
  CircleCheck,
  Star
} from "lucide-react";

import {
  toolNames
} from "@/shared/contracts/tools";
import type {
  TPage,
  TToolId
} from "@/shared/contracts/tools";

import useToolDialog from "./useToolDialog";
import reorderFavorites from "../../hooks/reorderFavorites";
import editFavorites from "./editFavorites";
import navigateResults from "./navigateResults";
import Categories from "./Categories";
import useLibrary from "./useLibrary";
import Matches from "./Matches";
import SearchHeader from "./SearchHeader";
import styles from "./ToolSearch.module.css";

interface ISearchProps {
  visible: TToolId[];
  favorites: TToolId[];
  page: TPage;
  select: (id: TToolId) => void;
  close: () => void;
  settings: () => void;
  change: (next: TToolId[]) => void;
  shortcut: string;
  error?: string;
}

interface IFeedback {
  message: string;
  previous?: TToolId[];
}

export default function ToolSearch({
  visible,
  favorites,
  page,
  select,
  close,
  settings,
  change,
  shortcut,
  error
}: ISearchProps): React.JSX.Element {
  const {
    query, category, manage, enabled, categories, results, choose, search
  } = useLibrary(visible, favorites);

  const [
    feedback,
    setFeedback
  ] = useState<IFeedback>();

  const searching = Boolean(query.trim());

  const count = results.reduce((sum, group) => {
    return sum + group.ids.length;
  }, 0);

  if (error && feedback) {
    setFeedback(undefined);
  }

  const ref = useToolDialog(close, category, query);

  function edit(id: TToolId, step: -1 | 0 | 1, target?: TToolId): void {
    const next = target ? reorderFavorites(favorites, visible, id, target) : editFavorites(favorites, visible, id, step);

    const name = toolNames[id];

    const message = favorites.includes(id) ? `已取消收藏「${name}」` : `已收藏「${name}」`;

    setFeedback({
      previous: favorites,
      message: step || target ? `${name}已移至第 ${next.filter(item => {
        return visible.includes(item);
      }).indexOf(id) + 1} 位` : message
    });
    change(next);
  }

  function view(next: string): void {
    choose(next);
    setFeedback(undefined);
  }

  function undo(): void {
    if (!feedback?.previous) {
      return;
    }

    change(feedback.previous);
    setFeedback({
      message: "已撤销上一步"
    });
    ref.current?.querySelector("input")?.focus({
      preventScroll: true
    });
  }

  const info = manage ? "拖动工具或点击上下箭头调整收藏顺序" : "点击星标，将工具固定到侧边栏";

  const hint = searching ? `找到 ${count} 个工具` : info;

  const Status = error ? CircleAlert : (feedback ? CircleCheck : Star);

  return createPortal(
      <>
        <div
          className={styles.cover}
          aria-hidden
          onClick={close} />

        <dialog
          ref={ref}
          id="tool-library"
          className={styles.picker}
          aria-labelledby="library-title"
          onKeyDown={navigateResults}>
          <SearchHeader
            shortcut={shortcut}
            query={query}
            manage={manage}
            setQuery={value => {
              search(value);
              setFeedback(undefined);
            }}
            close={close} />

          <div className={styles.browser}>
            <Categories
              groups={categories}
              visible={visible.length}
              saved={enabled.length}
              category={category}
              choose={view}
              settings={settings} />

            <Matches
              groups={results}
              page={page}
              favorites={favorites}
              manage={manage}
              searching={searching}
              empty={visible.length === 0}
              settings={settings}
              select={select}
              edit={edit}
              reorder={(source, target) => {
                return edit(source, 0, target);
              }}
              browse={() => {
                return view("全部工具");
              }} />
          </div>

          <footer className={styles.status}>
            <span
              role="status"
              data-error={Boolean(error)}>
              <Status
                size={16}
                aria-hidden />

              {error || feedback?.message || hint}
            </span>

            {!error && feedback?.previous && <button onClick={undo}>撤销</button>}

            {!feedback && !error && (
              <span aria-hidden>
                <kbd>↑ ↓</kbd>
                <span>选择</span>
                <kbd>Enter</kbd>
                <span>打开</span>
                <kbd>Esc</kbd>
                <span>关闭</span>
              </span>
            )}
          </footer>
        </dialog>
      </>,
      document.body
  );
}
