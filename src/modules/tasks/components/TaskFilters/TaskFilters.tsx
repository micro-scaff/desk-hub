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
