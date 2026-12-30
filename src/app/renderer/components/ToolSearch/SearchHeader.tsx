import {
  Search,
  X
} from "lucide-react";

import t from "@/i18";

import styles from "./ToolSearch.module.css";

interface IProps {
  shortcut: string;
  query: string;
  manage: boolean;
  setQuery: (value: string) => void;
  close: () => void;
}

/**
 * 展示工具搜索框，并在没有关键词时提示唤起快捷键。
 * @param props 搜索栏状态和操作。
 * @param props.shortcut 唤起工具库的快捷键文案。
 * @param props.query 当前搜索词。
 * @param props.manage 是否仅搜索已收藏的工具。
 * @param props.setQuery 更新搜索词的回调。
 * @param props.close 关闭工具库的回调。
 * @returns 工具库顶部的搜索栏。
 */
export default function SearchHeader({
  shortcut, query, manage, setQuery, close
}: IProps): React.JSX.Element {
  return (
    <header className={styles.header}>
      <h2 id="library-title">
        {t("common:toolbox")}
      </h2>

      <div className={styles.search}>
        <Search
          size={18}
          aria-hidden />

        <input
          type="text"
          role="searchbox"
          aria-label={t("common:searchTools")}
          aria-controls="tool-matches"
          placeholder={t((manage) ? "common:searchFavoriteTools" : "common:searchAllToolsOrCategories")}
          autoComplete="off"
          value={query}
          onChange={event => {
            return setQuery(event.target.value);
          }} />

        {query ? (
          <button
            title={t("common:clearSearch")}
            aria-label={t("common:clearSearch")}
            onClick={() => {
              return setQuery("");
            }}>
            <X
              size={15}
              aria-hidden />
          </button>
        ) : (
          <kbd>
            {shortcut}
          </kbd>
        )}
      </div>

      <button
        title={t("common:closeEsc")}
        aria-label={t("common:closeAllTools")}
        onClick={close}>
        <X
          size={19}
          aria-hidden />
      </button>
    </header>
  );
}
