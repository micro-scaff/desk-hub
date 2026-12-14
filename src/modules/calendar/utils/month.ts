import {
  Solar,
  SolarUtil
} from "lunar-javascript";
import type {
  ISolarDay
} from "lunar-javascript";

import {
  holiday
} from "../data/holidays";

export interface ICalendarDay {
  key: string;
  day: number;
  weekday: string;
  outside: boolean;
  status: ReturnType<typeof holiday>;
  lunarYear: string;
  lunarDate: string;
  festivals: string;
  label: string;
}

export const minDate = "1900-01-01";
export const maxDate = "2100-12-31";

export function chinaToday(): string {
  return new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Shanghai"
  });
}

export function solarDate(key: string): ISolarDay {
  const [
    year,
    month,
    day
  ] = key.split("-").map(Number);

  return Solar.fromYmd(year, month, day);
}

export function monthGrid(year: number, month: number): ICalendarDay[] {
  const first = Solar.fromYmd(year, month, 1);

  const leading = (first.getWeek() + 6) % 7;

  const count = Math.ceil((leading + SolarUtil.getDaysOfMonth(year, month)) / 7) * 7;

  return Array.from({
    length: count
  }, (_value, index) => {
    const date = first.next(index - leading);

    const lunar = date.getLunar();

    const lunarMonth = `${lunar.getMonthInChinese()}月`;

    const lunarDay = lunar.getDayInChinese();

    const holidays = [
      ...lunar.getFestivals(),
      lunar.getJieQi(),
      ...date.getFestivals()
    ].filter(Boolean);

    const key = date.toYmd();

    return {
      key,
      day: date.getDay(),
      weekday: `星期${date.getWeekInChinese()}`,
      outside: date.getMonth() !== month,
      status: holiday(date.getYear(), date.getMonth(), date.getDay()),
      lunarYear: `${lunar.getYearInGanZhi()}${lunar.getYearShengXiao()}年`,
      lunarDate: lunarMonth + lunarDay,
      festivals: holidays.join(" · "),
      label: holidays[0] || (lunarDay === "初一" ? lunarMonth : lunarDay)
    };
  });
}
