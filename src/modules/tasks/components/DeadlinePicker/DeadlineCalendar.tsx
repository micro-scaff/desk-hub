import {
  useLayoutEffect,
  useRef
} from "react";
import type {
  JSX,
  KeyboardEvent
} from "react";

import {
  ChevronLeft,
  ChevronRight
} from "lucide-react";

import styles from "./DeadlineCalendar.module.css";

interface IProps {
  value: string;
  now: number;
  change: (day: string) => void;
}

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

export default function DeadlineCalendar({
  value, now, change
}: IProps): JSX.Element {
  const selectedRef = useRef<HTMLButtonElement>(null);

  // 展开即定位到当前日期，随后只在按方向键翻页时跟随选中项。
  const movingRef = useRef(true);

  const month = value.slice(0, 7);

  const first = `${month}-01`;

  const leading = (new Date(first).getUTCDay() + 6) % 7;

  const today = new Date(now).toLocaleDateString("sv-SE");

  const days = Array.from({
    length: 42
  }, (_item, index) => {
    return offsetDay(first, index - leading);
  });

  useLayoutEffect(() => {
    if (!movingRef.current) {
      return;
    }

    selectedRef.current?.focus();
    movingRef.current = false;
  }, [
    value
  ]);

  function move(event: KeyboardEvent<HTMLButtonElement>): void {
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
          aria-label="上个月"
          disabled={month === "0001-01"}
          onClick={() => {
            change(offsetMonth(value, -1));
          }}>
          <ChevronLeft
            size={16}
            aria-hidden />
        </button>

        <strong>
          {`${month.slice(0, 4)} 年 ${Number(month.slice(5))} 月`}
        </strong>

        <button
          type="button"
          aria-label="下个月"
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
          今天
        </button>
      </div>

      <div
        className={styles.days}
        role="group"
        tabIndex={-1}
        aria-label="截止日期，方向键切换日期，翻页键切换月份，配合 Shift 切换年份">
        {Array.from("一二三四五六日", label => {
          return (
            <span key={label}>
              {label}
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
