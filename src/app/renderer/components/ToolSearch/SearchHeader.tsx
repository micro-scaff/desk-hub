import {
  ArrowLeft,
  Search,
  Star,
  X
} from "lucide-react";

import styles from "./ToolSearch.module.css";

interface IProps {
  total: number;
  count: number;
  shortcut: string;
  query: string;
  manage: boolean;
  setQuery: (value: string) => void;
  toggle: () => void;
  close: () => void;
}

export default function SearchHeader({
  total,
  count,
  shortcut,
  query,
  manage,
  setQuery,
  toggle,
  close
}: IProps): React.JSX.Element {
  const ToggleIcon = manage ? ArrowLeft : Star;

  const label = manage ? "返回全部" : "已收藏";

  return (
    <>
      <header className={styles.header}>
        <h2 id="library-title">
          {manage ? "我的收藏" : "全部工具"}

          <span>
            {`${manage ? count : total} 项`}
          </span>
        </h2>

        <button
          className={styles.manage}
          data-active={manage}
          title={manage ? "显示全部工具" : "查看收藏并排序"}
          aria-label={label}
          onClick={toggle}>
          <ToggleIcon
            size={15}
            aria-hidden />

          {label}

          {!manage && (
            <span>
              {count}
            </span>
          )}
        </button>

        <button
          title="关闭 (Esc)"
          aria-label="关闭全部工具"
          onClick={close}>
          <X
            size={18}
            aria-hidden />
        </button>
      </header>

      <div className={styles.search}>
        <Search
          size={17}
          aria-hidden />

        <input
          type="text"
          role="searchbox"
          aria-label="搜索工具"
          aria-controls="tool-matches"
          placeholder={manage ? "搜索已收藏的工具" : "搜索工具或分类"}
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
    </>
  );
}
