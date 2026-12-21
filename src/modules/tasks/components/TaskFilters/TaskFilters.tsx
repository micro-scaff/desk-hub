import type {
  JSX,
  RefObject
} from "react";

import {
  Search
} from "lucide-react";

import styles from "./TaskFilters.module.css";

interface IFiltersProps {
  filter: string;
  query: string;
  searchRef: RefObject<HTMLInputElement | null>;
  total: number;
  done: number;
  setFilter: (filter: string) => void;
  setQuery: (query: string) => void;
}

export default function TaskFilters({
  filter, query, searchRef, total, done, setFilter, setQuery
}: IFiltersProps): JSX.Element {
  const counts: Record<string, number> = {
    全部: total,
    待完成: total - done,
    已完成: done
  };

  return (
    <div className={styles.bar}>
      <nav aria-label="待办状态">
        {Object.entries(counts).map(([
          label,
          count
        ]) => {
          return (
            <button
              key={label}
              aria-pressed={label === filter}
              onClick={() => {
                setFilter(label);
              }}>
              {label}

              <span>
                {count}
              </span>
            </button>
          );
        })}
      </nav>

      <label className={styles.search}>
        <Search
          size={16}
          aria-hidden />

        <input
          ref={searchRef}
          type="search"
          aria-label="搜索待办"
          placeholder="搜索标题或描述"
          value={query}
          onChange={event => {
            setQuery(event.target.value);
          }} />
      </label>

      <span
        role="status"
        className={styles.status}>
        {`当前显示${filter} ${counts[filter]} 项，共有 ${total - done} 项待完成、${done} 项已完成`}
      </span>
    </div>
  );
}
