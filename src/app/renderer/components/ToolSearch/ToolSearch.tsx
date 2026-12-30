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

import t from "@/i18";
import type {
  TToolId
} from "@/shared/contracts/tools";

import favoriteMessage from "./favoriteMessage";
import type ISearchProps from "./ISearchPropsToolSearch";
import type IFeedback from "./IFeedbackToolSearch";
import useToolDialog from "./useToolDialog";
import reorderFavorites from "../../hooks/reorderFavorites";
import editFavorites from "./editFavorites";
import navigateResults from "./navigateResults";
import Categories from "./Categories";
import useLibrary from "./useLibrary";
import Matches from "./Matches";
import SearchHeader from "./SearchHeader";
import styles from "./ToolSearch.module.css";

/**
 * 显示工具箱，支持按分类浏览、搜索和管理收藏。
 * @param props 工具列表、当前页面和导航操作。
 * @returns 挂载在主窗口的工具箱弹窗。
 */
export default function ToolSearch(props: ISearchProps): React.JSX.Element {
  const {
    visible, favorites, page, select, close, settings, change, shortcut, error
  } = props;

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

    const position = step || target ? next.filter(item => {
      return visible.includes(item);
    }).indexOf(id) + 1 : undefined;

    setFeedback({
      previous: favorites,
      message: favoriteMessage(id, favorites, position)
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
      message: t("common:lastActionUndone")
    });
    ref.current?.querySelector("input")?.focus({
      preventScroll: true
    });
  }

  const info = t(manage ? "common:dragToolsOrUseTheArrowsToReorder" : "common:clickTheStarToPinAToolTo");

  const hint = searching ? t("common:toolsFound", {
    value1: String(count)
  }) : info;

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

            {!error && feedback?.previous && (
              <button onClick={undo}>
                {t("common:undo")}
              </button>
            )}

            {!feedback && !error && (
              <span aria-hidden>
                <kbd>↑ ↓</kbd>

                <span>
                  {t("common:select")}
                </span>

                <kbd>Enter</kbd>

                <span>
                  {t("common:open")}
                </span>

                <kbd>Esc</kbd>

                <span>
                  {t("common:close")}
                </span>
              </span>
            )}
          </footer>
        </dialog>
      </>,
      document.body
  );
}
