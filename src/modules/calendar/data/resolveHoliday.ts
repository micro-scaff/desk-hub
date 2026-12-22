import type ICalendarDay from "../types/ICalendarDay";
import type IHolidayMonth from "../types/IHolidayMonth";
import {
  holiday
} from "./holidays";

/**
 * 合并年度公告、本地历法及月度参考。下一年度通知中的跨年安排优先，网页参考仍标为估算。
 * @param key 公历日期。
 * @param network 已下载的调休数据。
 * @returns 日期的休班标记及是否尚待确认。
 */
export default function resolveHoliday(key: string, network?: IHolidayMonth): Pick<ICalendarDay, "status" | "holidayEstimated"> {
  const [
    year,
    month,
    day
  ] = key.split("-").map(Number);

  const plans = network?.plans ?? [];

  for (let index = plans.length - 1; index >= 0; index--) {
    const plan = plans[index];

    if (Object.hasOwn(plan.days, key)) {
      return {
        status: plan.days[key]
      };
    }
  }

  if (plans.some(plan => {
    return plan.year === year;
  })) {
    return {
      status: ""
    };
  }

  const local = holiday(year, month, day);

  if (local !== undefined) {
    return {
      status: local
    };
  }

  return {
    status: network?.reference?.[key],
    holidayEstimated: true
  };
}
