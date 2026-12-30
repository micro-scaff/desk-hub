import {
  Solar,
  SolarUtil
} from "lunar-javascript";

import resolveHoliday from "../data/resolveHoliday";
import type IHolidayMonth from "../types/IHolidayMonth";
import type {
  ICalendarDay
} from "../types";

/**
 * 生成周一到周日排列的月历，用相邻月份的日期补齐首尾两周。
 * @param year 公历年份。
 * @param month 公历月份，范围为 1 至 12。
 * @param network 可选的年度调休公告与月度参考数据。
 * @returns 按日期排列、带农历和节假日信息的月历单元格。
 */
export default function monthGrid(year: number, month: number, network?: IHolidayMonth): ICalendarDay[] {
  const first = Solar.fromYmd(year, month, 1);

  // 日期库用 0 表示周日，换算成以周一为首列的偏移量。
  const leading = (first.getWeek() + 6) % 7;

  const count = Math.ceil((leading + SolarUtil.getDaysOfMonth(year, month)) / 7) * 7;

  return Array.from({
    length: count
  }, (_value, index) => {
    const date = first.next(index - leading);

    const lunar = date.getLunar();

    const lunarMonth = `${lunar.getMonthInChinese()}月`;

    const lunarDay = lunar.getDayInChinese();

    // 网格优先展示第一个节日或节气，侧栏保留当天所有节日和节气。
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
      ...resolveHoliday(key, network),
      lunarYear: `${lunar.getYearInGanZhi()}${lunar.getYearShengXiao()}年`,
      lunarDate: lunarMonth + lunarDay,
      festivals: holidays.join(" · "),
      label: holidays[0] || (lunarDay === "初一" ? lunarMonth : lunarDay)
    };
  });
}
