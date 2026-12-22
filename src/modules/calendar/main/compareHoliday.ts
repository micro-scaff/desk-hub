import type IHolidayMonth from "../types/IHolidayMonth";
import {
  holiday
} from "../data/holidays";
import resolveHoliday from "../data/resolveHoliday";
import calendarLog from "./calendarLog";

function working(status: "班" | "休" | "" | undefined, date: Date): boolean {
  return status === "班" || (status !== "休" && date.getUTCDay() !== 0 && date.getUTCDay() !== 6);
}

/**
 * 比较实际工作日而非相邻周末的显示标记，数据差异记录日志以便核查。
 * @param root 用户数据目录。
 * @param year 查询年份。
 * @param month 查询月份。
 * @param network 在线年度公告及月度参考。
 * @returns 比对结束。
 */
export default async function compareHoliday(root: string, year: number, month: number, network: IHolidayMonth): Promise<void> {
  const count = new Date(Date.UTC(year, month, 0)).getUTCDate();

  const differences: string[] = [];

  for (let day = 1; day <= count; day++) {
    const date = new Date(Date.UTC(year, month - 1, day));

    const key = date.toISOString().slice(0, 10);

    const local = holiday(year, month, day);

    const value = resolveHoliday(key, network);

    if (!value.holidayEstimated && local !== undefined && working(local, date) !== working(value.status, date)) {
      differences.push(`${key} 年度公告与本地库不同`);
    }

    if (network.reference && !value.holidayEstimated && working(network.reference[key], date) !== working(value.status, date)) {
      differences.push(`${key} 万年历参考与正式数据不同`);
    }
  }

  if (differences.length > 0) {
    await calendarLog(root, differences.join("；"));
  }
}
