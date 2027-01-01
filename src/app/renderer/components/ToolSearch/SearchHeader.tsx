/**
 * 组合工具搜索框、清空和关闭按钮。
 */
import {
  Search,
  X
} from "lucide-react";

import t from "@/i18";

import styles from "./ToolSearch.module.css";

interface IProps {
  query: string;
  setQuery: (value: string) => void;
  close: () => void;
}

/**
 * 展示工具搜索框，有关键词时允许清空。
 * @param props 搜索栏状态和操作。
 * @param props.query 当前搜索词。
 * @param props.setQuery 更新搜索词的回调。
 * @param props.close 关闭搜索弹窗的回调。
 * @returns 弹窗顶部的搜索栏。
 */
export default function SearchHeader({
  query, setQuery, close
}: IProps): React.JSX.Element {
  return (
    <header className={styles.header}>
      <h2 id="library-title">
        {t("common:searchTools")}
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
          placeholder={t("common:searchAllToolsOrCategories")}
          autoComplete="off"
          value={query}
          onChange={event => {
            return setQuery(event.target.value);
          }} />

        {query && (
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
        )}
      </div>

      <button
        title={t("common:close")}
        aria-label={t("common:closeAllTools")}
        onClick={close}>
        <X
          size={19}
          aria-hidden />
      </button>
    </header>
  );
}
