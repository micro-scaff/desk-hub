import * as React from "react";

import {
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import formatWeekday from "@/i18/formatWeekday";
import t from "@/i18";

import type IProps from "./IPropsDeadlineCalendar";
import styles from "./DeadlineCalendar.module.css";

const offsets: Record<string, number> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7
};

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
 * 选择待办截止日期，支持按键移动和切换月份。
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

  // 展开即定位到当前日期，随后只在按方向键翻页时跟随选中项。
  const movingRef = React.useRef(true);

  const month = value.slice(0, 7);

  const first = `${month}-01`;

  const leading = (new Date(first).getUTCDay() + 6) % 7;

  const today = new Date(now).toLocaleDateString("sv-SE");

  const days = Array.from({
    length: 42
  }, (_item, index) => {
    return offsetDay(first, index - leading);
  });

  React.useLayoutEffect(() => {
    if (!movingRef.current) {
      return;
    }

    selectedRef.current?.focus();
    movingRef.current = false;
  }, [
    value
  ]);

  function move(event: React.KeyboardEvent<HTMLButtonElement>): void {
    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    const {
      key
    } = event;

    const offset = offsets[key];

    let next: string;

    if (offset) {
      next = offsetDay(value, offset);
    } else if (key === "PageDown" || key === "PageUp") {
      next = offsetMonth(value, (key === "PageDown" ? 1 : -1) * (event.shiftKey ? 12 : 1));
    } else {
      return;
    }

    event.preventDefault();

    if (allowed(next)) {
      if (!next.startsWith(month)) {
        event.currentTarget.parentElement?.focus();
      }

      movingRef.current = true;
      change(next);
    }
  }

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
        tabIndex={-1}
        aria-label={t("tasks:dueDateUseArrowKeysForDatesPage")}>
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
              tabIndex={selected ? 0 : -1}
              disabled={!allowed(day)}
              data-outside={!day.startsWith(month)}
              aria-current={day === today ? "date" : undefined}
              aria-pressed={selected}
              aria-label={day}
              onKeyDown={move}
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
