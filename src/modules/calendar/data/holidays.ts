import {
  HolidayUtil
} from "lunar-javascript";

import hasLocalHolidayYear from "./hasLocalHolidayYear";

/**
 * 查询中国大陆已收录的放假调休安排。空字符串表示普通日期，undefined 表示年度数据不完整或未收录。
 * @param year 公历年份。
 * @param month 公历月份。
 * @param day 公历日期。
 * @returns 放假、补班或普通日期的标记，未收录年份返回 undefined。
 */
export function holiday(year: number, month: number, day: number): "班" | "休" | "" | undefined {
  if (!hasLocalHolidayYear(year)) {
    return undefined;
  }

  // 国办发明电〔2012〕33号：历法库漏记这两次周末补班。
  if (year === 2013 && ((month === 4 && day === 7) || (month === 10 && day === 12))) {
    return "班";
  }

  // 国办发明电〔2011〕45号：假期后的正常工作日不属于调休补班。
  if (year === 2012 && ((month === 5 && day === 2) || (month === 10 && day === 8))) {
    return "";
  }

  const entry = HolidayUtil.getHoliday(year, month, day);

  if (!entry) {
    return "";
  }

  return entry.isWork() ? "班" : "休";
}
