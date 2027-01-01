/**
 * 显示待办截止日期和月份切换控件。
 */
import * as React from "react";

import {
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import formatWeekday from "@/i18/formatWeekday";
import t from "@/i18";

import type IProps from "./IPropsDeadlineCalendar";
import styles from "./DeadlineCalendar.module.css";

// 在 UTC 中只做日历运算，避免夏令时切换导致一天少一小时。
function offsetDay(date: string, days: number): string {
  const next = new Date(date);

  next.setUTCDate(next.getUTCDate() + days);

  return next.toISOString().split("T", 1)[0];
}

function offsetMonth(date: string, months: number): string {
  const next = new Date(date);

  const current = next.getUTCDate();

  next.setUTCMonth(next.getUTCMonth() + months + 1, 0);
  next.setUTCDate(Math.min(current, next.getUTCDate()));

  return next.toISOString().split("T", 1)[0];
}

function allowed(day: string): boolean {
  return day >= "0001-01-01" && day <= "9999-12-31";
}

/**
 * 通过日期和月份按钮选择待办截止日期。
 * @param props 所选日期、当前时刻及日期变更操作。
 * @param props.value 当前选中的 YYYY-MM-DD 日期。
 * @param props.now 用于标记本地今天的毫秒时间戳。
 * @param props.change 选中日期后接收新日期的回调。
 * @returns 带月份导航的日期网格。
 */
export default function DeadlineCalendar({
  value, now, change
}: IProps): React.JSX.Element {
  const selectedRef = React.useRef<HTMLButtonElement>(null);

  // 只在首次展开时定位到已选日期，切换月份后让焦点留在操作按钮上。
  React.useLayoutEffect(() => {
    selectedRef.current?.focus();
  }, []);

  const month = value.slice(0, 7);

  const first = `${month}-01`;

  const leading = (new Date(first).getUTCDay() + 6) % 7;

  const today = new Date(now).toLocaleDateString("sv-SE");

  const days = Array.from({
    length: 42
  }, (_item, index) => {
    return offsetDay(first, index - leading);
  });

  return (
    <div className={styles.calendar}>
      <div className={styles.toolbar}>
        <button
          type="button"
          aria-label={t("tasks:previousMonth")}
          disabled={month === "0001-01"}
          onClick={() => {
            change(offsetMonth(value, -1));
          }}>
          <ChevronLeft
            size={16}
            aria-hidden />
        </button>

        <strong>
          {t("tasks:text", {
            value1: String(month.slice(0, 4)),
            value2: month.slice(5).replace(/^0/, "")
          })}
        </strong>

        <button
          type="button"
          aria-label={t("tasks:nextMonth")}
          disabled={month === "9999-12"}
          onClick={() => {
            change(offsetMonth(value, 1));
          }}>
          <ChevronRight
            size={16}
            aria-hidden />
        </button>

        <button
          type="button"
          onClick={() => {
            change(today);
          }}>
          {t("tasks:today")}
        </button>
      </div>

      <div
        className={styles.days}
        role="group"
        aria-label={t("tasks:dueDate")}>
        {Array.from("一二三四五六日", (_label, index) => {
          return (
            <span key={formatWeekday(index)}>
              {formatWeekday(index)}
            </span>
          );
        })}

        {days.map(day => {
          const selected = day === value;

          return (
            <button
              key={day}
              type="button"
              ref={selected ? selectedRef : undefined}
              disabled={!allowed(day)}
              data-outside={!day.startsWith(month)}
              aria-current={day === today ? "date" : undefined}
              aria-pressed={selected}
              aria-label={day}
              onClick={() => {
                change(day);
              }}>
              {Number(day.slice(-2))}
            </button>
          );
        })}
      </div>
    </div>
  );
}
