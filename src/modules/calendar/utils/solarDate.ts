import {
  Solar
} from "lunar-javascript";
import type {
  ISolarDay
} from "lunar-javascript";

/**
 * 按公历年月日创建历法对象，避免系统时区改变选中日期。
 * @param key 格式为 YYYY-MM-DD 的公历日期。
 * @returns 支持日期运算和农历查询的公历对象。
 */
export default function solarDate(key: string): ISolarDay {
  const [
    year,
    month,
    day
  ] = key.split("-").map(Number);

  return Solar.fromYmd(year, month, day);
}
