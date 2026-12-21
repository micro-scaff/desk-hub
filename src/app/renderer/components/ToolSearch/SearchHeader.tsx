import {
  Search,
  X
} from "lucide-react";

import styles from "./ToolSearch.module.css";

interface IProps {
  shortcut: string;
  query: string;
  manage: boolean;
  setQuery: (value: string) => void;
  close: () => void;
}

export default function SearchHeader({
  shortcut, query, manage, setQuery, close
}: IProps): React.JSX.Element {
  return (
    <header className={styles.header}>
      <h2 id="library-title">工具箱</h2>

      <div className={styles.search}>
        <Search
          size={18}
          aria-hidden />

        <input
          type="text"
          role="searchbox"
          aria-label="搜索工具"
          aria-controls="tool-matches"
          placeholder={manage ? "搜索已收藏的工具" : "搜索全部工具或分类"}
          autoComplete="off"
          value={query}
          onChange={event => {
            return setQuery(event.target.value);
          }} />

        {query ? (
          <button
            title="清空搜索"
            aria-label="清空搜索"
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
        title="关闭 (Esc)"
        aria-label="关闭全部工具"
        onClick={close}>
        <X
          size={19}
          aria-hidden />
      </button>
    </header>
  );
}
