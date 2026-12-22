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

import t from "@/i18";

import {
  dateRange
} from "../../utils";
import DateSelect from "../DateSelect/DateSelect";
import calendar from "../../calendar.module.css";
import styles from "./MonthToolbar.module.css";

interface IToolbarProps {
  date: ISolarDay;
  today: string;
  onSelect: (key: string) => void;
}

const firstYear = Number(dateRange.min.slice(0, 4));

const lastYear = Number(dateRange.max.slice(0, 4));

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

/**
 * 月历年月导航，选中非当天日期时提供回到今天的入口。
 * @param props 月历导航参数。
 * @param props.date 当前选中日期。
 * @param props.today 北京时间当天的日期。
 * @param props.onSelect 日期切换回调。
 * @returns 月历工具栏。
 */
export default function MonthToolbar({
  date, today, onSelect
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

      {date.toYmd() !== today && (
        <button
          className="btn"
          type="button"
          title={t("calendar:goToToday")}
          onClick={() => {
            onSelect(today);
          }}>
          {t("calendar:today")}
        </button>
      )}

      <button
        className={calendar.icon}
        aria-label={t("calendar:previousMonth")}
        disabled={year === firstYear && month === 1}
        onClick={() => {
          return shiftMonth(-1);
        }}>
        <ChevronLeft size={18} />
      </button>

      <button
        className={calendar.icon}
        aria-label={t("calendar:nextMonth")}
        disabled={year === lastYear && month === 12}
        onClick={() => {
          return shiftMonth(1);
        }}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
