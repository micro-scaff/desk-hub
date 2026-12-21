import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  KeyboardEvent,
  ReactElement
} from "react";

import {
  dateRange,
  solarDate
} from "../../utils";
import type {
  ICalendarDay,
  ITaskDay
} from "../../types";
import DayMarks from "./DayMarks";
import styles from "./MonthGrid.module.css";

interface IMonthGridProps {
  days: ICalendarDay[];
  today: string;
  selected: string;
  marked: Set<string>;
  grouped: ReadonlyMap<string, ITaskDay>;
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

const offsets: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7
};

export default function MonthGrid({
  days, today, selected, marked, grouped, onSelect
}: IMonthGridProps): ReactElement {
  const selectedButtonRef = useRef<HTMLButtonElement>(null);

  const movingRef = useRef(false);

  // 跨月时目标日期的按钮可能尚未挂载。仅方向键操作跟随焦点，月份选择器保留焦点。
  useLayoutEffect(() => {
    if (!movingRef.current) {
      return;
    }

    selectedButtonRef.current?.focus();
    movingRef.current = false;
  }, [
    selected
  ]);

  function move(event: KeyboardEvent<HTMLButtonElement>): void {
    const offset = offsets[event.key];

    if (!offset || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    event.preventDefault();
    const next = solarDate(selected).next(offset).toYmd();

    if (next >= dateRange.min && next <= dateRange.max) {
      movingRef.current = true;
      onSelect(next);
    }
  }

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

      <div
        className={styles.grid}
        data-tasks={days.some(day => {
          return grouped.has(day.key);
        })}
        role="group"
        aria-label="月历，使用方向键切换日期">
        {days.map(day => {
          const chosen = day.key === selected;

          const due = grouped.get(day.key);

          const summary = due && `待完成 ${due.pending} 项，已完成 ${due.done} 项`;

          return (
            <button
              key={day.key}
              ref={chosen ? selectedButtonRef : undefined}
              tabIndex={chosen ? 0 : -1}
              disabled={day.key < dateRange.min || day.key > dateRange.max}
              aria-label={[
                day.key,
                day.weekday,
                day.lunarDate,
                day.festivals,
                day.status,
                marked.has(day.key) && "有日程",
                summary
              ].filter(Boolean).join(" ")}
              title={summary}
              aria-pressed={chosen}
              aria-current={day.key === today ? "date" : undefined}
              data-outside={day.outside}
              onKeyDown={move}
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

              <DayMarks
                appointment={marked.has(day.key)}
                due={due} />
            </button>
          );
        })}
      </div>
    </>
  );
}
