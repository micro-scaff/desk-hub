import type {
  ReactElement
} from "react";

import {
  dateRange
} from "../../utils";
import type {
  ICalendarDay
} from "../../types";
import styles from "./MonthGrid.module.css";

interface IMonthGridProps {
  days: ICalendarDay[];
  today: string;
  selected: string;
  marked: Set<string>;
  onSelect: (key: string) => void;
}

const weekdays = [
  "一",
  "二",
  "三",
  "四",
  "五",
  "六",
  "日"
];

export default function MonthGrid({
  days, today, selected, marked, onSelect
}: IMonthGridProps): ReactElement {
  return (
    <>
      <div className={styles.weekdays}>
        {weekdays.map(name => {
          return (
            <span key={name}>
              {`周${name}`}
            </span>
          );
        })}
      </div>

      <div className={styles.grid}>
        {days.map(day => {
          return (
            <button
              key={day.key}
              disabled={day.key < dateRange.min || day.key > dateRange.max}
              aria-label={[
                day.key,
                day.weekday,
                day.festivals,
                day.status,
                marked.has(day.key) && "有日程"
              ].filter(Boolean).join(" ")}
              aria-pressed={day.key === selected}
              aria-current={day.key === today ? "date" : undefined}
              data-outside={day.outside}
              onClick={() => {
                return onSelect(day.key);
              }}>
              <strong>
                {day.day}
              </strong>

              <span className={day.festivals ? styles.festival : undefined}>
                {day.label}
              </span>

              {day.status && (
                <small data-status={day.status}>
                  {day.status}
                </small>
              )}

              {marked.has(day.key) && <i />}
            </button>
          );
        })}
      </div>
    </>
  );
}
