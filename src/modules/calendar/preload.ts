import {
  ipcRenderer
} from "electron";

import type IHolidayMonth from "./types/IHolidayMonth";

/**
 * 读取或更新指定月份的节假日参考数据。
 * @param year 公历年份。
 * @param month 公历月份。
 * @param online 是否允许联网更新。
 * @returns 已校验的节假日数据。
 */
export default function calendarHolidays(year: number, month: number, online: boolean): Promise<IHolidayMonth> {
  return ipcRenderer.invoke("calendar:holidays", year, month, online);
}
