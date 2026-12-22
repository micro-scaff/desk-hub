import {
  Solar
} from "lunar-javascript";

import type IHolidayPlan from "../types/IHolidayPlan";

const festivals = [
  "元旦",
  "春节",
  "清明",
  "劳动",
  "端午",
  "中秋",
  "国庆"
];

function validPaper(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  try {
    const url = new URL(value);

    return (url.protocol === "https:" || url.protocol === "http:") && (url.hostname === "gov.cn" || url.hostname.endsWith(".gov.cn")) && !url.username && !url.password;
  } catch {
    return false;
  }
}

/**
 * 校验开源年度 JSON，只有具备政府公告来源及完整节日安排的数据才作为正式数据。
 * @param value 接口返回的 JSON。
 * @param year 请求的通知年份。
 * @returns 已验证的年度数据，未发布或不完整时返回 null。
 */
export default function parseHolidayPlan(value: unknown, year: number): IHolidayPlan | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const record = value as Record<string, unknown>;

  if (record.year !== year || !Array.isArray(record.papers) || record.papers.length === 0 || !record.papers.every(validPaper) ||
    !Array.isArray(record.days) || record.days.length === 0 || record.days.length > 90) {
    return null;
  }

  const days: IHolidayPlan["days"] = {};

  const names = new Set<string>();

  let breaks = 0;

  for (const entry of record.days) {
    if (!entry || typeof entry !== "object" || typeof entry.date !== "string" || typeof entry.name !== "string" || typeof entry.isOffDay !== "boolean" || !(/^\d{4}-\d{2}-\d{2}$/).test(entry.date)) {
      return null;
    }

    const stamp = new Date(entry.date);

    if (!Number.isFinite(stamp.getTime()) || stamp.toISOString().slice(0, 10) !== entry.date ||
      entry.date < `${year - 1}-12-01` || entry.date > `${year + 1}-01-31` || Object.hasOwn(days, entry.date)) {
      return null;
    }

    days[entry.date] = entry.isOffDay ? "休" : "班";

    if (entry.isOffDay && stamp.getUTCFullYear() === year) {
      const solar = Solar.fromYmd(year, stamp.getUTCMonth() + 1, stamp.getUTCDate());

      const lunar = solar.getLunar();

      // 年度接口中的节日名称要和本地公农历日期相符，防止错年或错日仍通过校验。
      const actual = [
        ...solar.getFestivals(),
        ...lunar.getFestivals(),
        lunar.getJieQi()
      ].join(" ");

      for (const festival of festivals) {
        const named = entry.name.includes(festival) || (festival === "劳动" && entry.name.includes("五一"));

        if (named && actual.includes(festival)) {
          names.add(festival);
        }
      }

      breaks++;
    }
  }

  if (breaks < 13 || festivals.some(name => {
    return !names.has(name);
  })) {
    return null;
  }

  return {
    year,
    papers: record.papers,
    days
  };
}
