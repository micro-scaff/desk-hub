import type {
  JSX,
  RefObject
} from "react";

import {
  Search
} from "lucide-react";

import t from "@/i18";

import taskFilterLabel from "../../utils/taskFilterLabel";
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

/**
 * 展示待办状态计数和搜索入口。
 * @param props 当前筛选条件、记录数及变更操作。
 * @param props.filter 选中的待办状态。
 * @param props.query 搜索框中的关键词。
 * @param props.searchRef 用于恢复焦点的搜索框引用。
 * @param props.total 待办总数。
 * @param props.done 已完成数量。
 * @param props.setFilter 切换待办状态。
 * @param props.setQuery 更新搜索词。
 * @returns 状态筛选和搜索栏。
 */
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
      <nav aria-label={t("tasks:taskStatus")}>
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
              {taskFilterLabel(label)}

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
          aria-label={t("tasks:searchTasks")}
          placeholder={t("tasks:searchTitleOrDescription")}
          value={query}
          onChange={event => {
            setQuery(event.target.value);
          }} />
      </label>

      <span
        role="status"
        className={styles.status}>
        {t("tasks:showingItemsPendingAndCompleted", {
          value1: taskFilterLabel(filter),
          value2: String(counts[filter]),
          value3: String(total - done),
          value4: String(done)
        })}
      </span>
    </div>
  );
}
