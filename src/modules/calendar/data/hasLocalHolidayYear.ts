import {
  HolidayUtil
} from "lunar-javascript";

const checked = new Map<number, boolean>();

/**
 * 判断本地历法库是否包含完整年度安排，随数据包更新自动识别新年份。
 * @param year 公历年份。
 * @returns 本地库是否具有该年所有主要节假日的数据。
 */
export default function hasLocalHolidayYear(year: number): boolean {
  const known = checked.get(year);

  if (known !== undefined) {
    return known;
  }

  const required = year < 2008 ? [
    "元旦",
    "春节",
    "劳动",
    "国庆"
  ] : [
    "元旦",
    "春节",
    "清明",
    "劳动",
    "端午",
    "中秋",
    "国庆"
  ];

  const names = HolidayUtil.getHolidays(year).filter(entry => {
    return !entry.isWork();
  }).map(entry => {
    return entry.getName();
  });

  const supported = year >= 2002 && names.length >= (year >= 2025 ? 13 : 10) && required.every(name => {
    return names.some(actual => {
      return actual.includes(name);
    });
  });

  checked.set(year, supported);

  return supported;
}
