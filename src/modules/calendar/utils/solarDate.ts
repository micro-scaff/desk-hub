import {
  Solar
} from "lunar-javascript";
import type {
  ISolarDay
} from "lunar-javascript";

/** 直接传入公历年月日，避免系统时区改变选中日期。 */
export default function solarDate(key: string): ISolarDay {
  const [
    year,
    month,
    day
  ] = key.split("-").map(Number);

  return Solar.fromYmd(year, month, day);
}
