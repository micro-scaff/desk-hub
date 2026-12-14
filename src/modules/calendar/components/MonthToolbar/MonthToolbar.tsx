import type {
  ReactElement
} from "react";

import {
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import type {
  ISolarDay
} from "lunar-javascript";

import {
  chinaToday,
  maxDate,
  minDate
} from "../../utils/month";
import {
  DateSelect
} from "../DateSelect/DateSelect";
import calendar from "../../calendar.module.css";
import styles from "./MonthToolbar.module.css";

interface IToolbarProps {
  date: ISolarDay;
  onSelect: (key: string) => void;
}

const firstYear = Number(minDate.slice(0, 4));

const lastYear = Number(maxDate.slice(0, 4));

const years = Array.from({
  length: lastYear - firstYear + 1
}, (_value, i) => {
  return firstYear + i;
});

const months = Array.from({
  length: 12
}, (_value, i) => {
  return i + 1;
});

export function MonthToolbar({
  date, onSelect
}: IToolbarProps): ReactElement {
  const year = date.getYear();

  const month = date.getMonth();

  function shiftMonth(offset: number): void {
    onSelect(date.nextMonth(offset).toYmd());
  }

  return (
    <div className={styles.toolbar}>
      <DateSelect
        unit="年"
        values={years}
        value={year}
        onChange={next => {
          return shiftMonth((next - year) * 12);
        }} />

      <DateSelect
        unit="月"
        values={months}
        value={month}
        onChange={next => {
          return shiftMonth(next - month);
        }} />

      <button
        className={calendar.icon}
        aria-label="上个月"
        disabled={year === firstYear && month === 1}
        onClick={() => {
          return shiftMonth(-1);
        }}>
        <ChevronLeft size={18} />
      </button>

      <button
        className="btn"
        onClick={() => {
          return onSelect(chinaToday());
        }}>
        今天
      </button>

      <button
        className={calendar.icon}
        aria-label="下个月"
        disabled={year === lastYear && month === 12}
        onClick={() => {
          return shiftMonth(1);
        }}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
