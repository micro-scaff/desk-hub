import i18next from "i18next";

import t from "@/i18";

/**
 * 按本地年月日换算连续日序号，避免夏令时切换影响天数差。
 * @param date 要转换的本地时刻。
 * @returns 以 1970 年 1 月 1 日为零点的日序号。
 */
function calendarDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

/**
 * 使用当前语言显示相对日期或具体日期，时间沿用本地 24 小时制。
 * @param due 已保存的截止时间。
 * @param now 当前时间戳，单位为毫秒。
 * @returns 本地化的截止日期和时分，未设截止时间时返回空字符串。
 */
export default function formatDeadline(due: string, now: number): string {
  if (!due) {
    return "";
  }

  const date = new Date(due);

  const today = new Date(now);

  const relative = [
    "tasks:yesterday",
    "tasks:today",
    "tasks:tomorrow"
  ][calendarDay(date) - calendarDay(today) + 1];

  const year = date.getFullYear() === today.getFullYear() ? "" : `${date.getFullYear()}年`;

  const day = relative ? t(relative) : (i18next.language === "en-US"
    ? date.toLocaleDateString("en-US", {
      year: year ? "numeric" : undefined,
      month: "short",
      day: "numeric"
    })
    : `${year}${date.getMonth() + 1}月${date.getDate()}日`);

  const hours = String(date.getHours()).padStart(2, "0");

  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${day} ${hours}:${minutes}`;
}
