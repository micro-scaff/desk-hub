/**
 * 组合主窗口内的工具搜索、分类浏览和快速收藏弹窗。
 */
import {
  createPortal
} from "react-dom";

import {
  CircleAlert,
  CircleCheck,
  Search,
  Settings2,
  Star
} from "lucide-react";

import t from "@/i18";
import {
  useFavoriteActions
} from "@/settings/favorites";

import type ISearchProps from "./ISearchPropsToolSearch";
import useToolDialog from "./useToolDialog";
import navigateResults from "./navigateResults";
import Categories from "./Categories";
import useLibrary from "./useLibrary";
import Matches from "./Matches";
import SearchHeader from "./SearchHeader";
import styles from "./ToolSearch.module.css";

/**
 * 展示已启用工具，提供进入设置管理全部工具的入口。
 * @param props 工具列表、当前页面和导航操作。
 * @returns 挂载在主窗口的搜索弹窗。
 */
export default function ToolSearch(props: ISearchProps): React.JSX.Element {
  const {
    visible, favorites, page, select, close, settings, change, shortcut, error
  } = props;

  const {
    query, category, categories, results, choose, search
  } = useLibrary(visible);

  const {
    feedback, edit, undo, reset
  } = useFavoriteActions(favorites, visible, change, error);

  const ref = useToolDialog(close, category, query);

  /**
   * 切换分类时清除上一次收藏操作的提示。
   * @param next 分类名，空字符串表示全部已启用工具。
   * @returns {void} 无返回值。
   */
  function view(next: string): void {
    choose(next);
    reset();
  }

  /**
   * 撤销后按钮消失，将焦点交还给搜索框。
   * @returns {void} 无返回值。
   */
  function undoFavorite(): void {
    undo();
    ref.current?.querySelector("input")?.focus({
      preventScroll: true
    });
  }

  const count = results.reduce((sum, group) => {
    return sum + group.ids.length;
  }, 0);

  const showCount = Boolean(query.trim()) || !count;

  const hint = showCount ? t(count === 1 ? "common:oneToolFound" : "common:toolsFound", {
    value1: String(count)
  }) : t("common:clickTheStarToPinAToolTo");

  const Hint = showCount ? Search : Star;

  const Status = error ? CircleAlert : (feedback ? CircleCheck : Hint);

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
            setQuery={value => {
              search(value);
              reset();
            }}
            close={close} />

          <div className={styles.browser}>
            <Categories
              groups={categories}
              visible={visible.length}
              category={category}
              choose={view} />

            <Matches
              groups={results}
              page={page}
              favorites={favorites}
              empty={visible.length === 0}
              select={select}
              edit={edit}
              browse={() => {
                return view("");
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
              <button onClick={undoFavorite}>
                {t("common:undo")}
              </button>
            )}

            {!feedback && !error && count > 0 && (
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

            <button onClick={settings}>
              <Settings2
                size={16}
                aria-hidden />

              {t("common:manageAllTools")}
            </button>
          </footer>
        </dialog>
      </>,
      document.body
  );
}
