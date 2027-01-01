/**
 * 按月展示日期、节日、日程和待办标记。
 */
import type {
  ReactElement
} from "react";

import formatWeekday from "@/i18/formatWeekday";
import t from "@/i18";

import {
  dateRange
} from "../../utils";
import type {
  ICalendarDay,
  ITaskDay
} from "../../types";
import DayMarks from "./DayMarks";
import styles from "./MonthGrid.module.css";

interface IMonthGridProps {
  compact: boolean;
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

/**
 * 渲染带日期选择按钮的月历，编辑日程时采用紧凑布局。
 * @param props 月历日期、选中状态、事项标记及选择回调。
 * @param props.compact 是否使用紧凑布局。
 * @param props.days 月历日期。
 * @param props.today 今日日期。
 * @param props.selected 选中日期。
 * @param props.marked 含日程的日期。
 * @param props.grouped 按日期分组的待办。
 * @param props.onSelect 日期选择回调。
 * @returns 月历网格。
 */
export default function MonthGrid({
  compact, days, today, selected, marked, grouped, onSelect
}: IMonthGridProps): ReactElement {
  return (
    <>
      <div
        className={styles.weekdays}
        data-compact={compact}>
        {weekdays.map((name, index) => {
          return (
            <span key={name}>
              {formatWeekday(index)}
            </span>
          );
        })}
      </div>

      <div
        className={styles.grid}
        data-compact={compact}
        data-tasks={days.some(day => {
          return grouped.has(day.key);
        })}
        role="group"
        aria-label={t("calendar:monthlyCalendar")}>
        {days.map(day => {
          const chosen = day.key === selected;

          const due = grouped.get(day.key);

          const summary = due && `待完成 ${due.pending} 项，已完成 ${due.done} 项`;

          return (
            <button
              key={day.key}
              disabled={day.key < dateRange.min || day.key > dateRange.max}
              aria-label={[
                day.key,
                day.weekday,
                day.lunarDate,
                day.festivals,
                day.status,
                day.holidayEstimated && day.status && "参考调休安排",
                marked.has(day.key) && "有日程",
                summary
              ].filter(Boolean).join(" ")}
              title={[
                day.key,
                day.lunarDate,
                day.festivals,
                day.holidayEstimated && day.status && "参考调休安排，尚未确认",
                summary
              ].filter(Boolean).join(" · ")}
              aria-pressed={chosen}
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
