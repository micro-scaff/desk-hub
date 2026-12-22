import type {
  ICalendarDay
} from "../types";

/**
 * 统计所选月份的工作日，优先采用已收录的节假日和调休安排。
 * @param days 月历日期，可能包含相邻月份。
 * @returns 工作日总数及是否缺少调休安排。
 */
export default function countWorkdays(days: readonly ICalendarDay[]): { count: number;
estimated: boolean; } {
  let count = 0;

  let estimated = false;

  for (const day of days) {
    if (day.outside) {
      continue;
    }

    estimated ||= day.status === undefined || day.holidayEstimated === true;

    const weekend = day.weekday === "星期六" || day.weekday === "星期日";

    if (day.status === "班" || (day.status !== "休" && !weekend)) {
      count++;
    }
  }

  return {
    count,
    estimated
  };
}
