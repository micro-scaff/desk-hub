/**
 * 按设备本地日历生成稳定的日期键，避免按 UTC 提前或推迟判定跨天。
 * @param now 当前时间戳，单位为毫秒。
 * @returns 年月日字符串。
 */
export default function localDate(now: number): string {
  const date = new Date(now);

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${date.getFullYear()}-${month}-${day}`;
}
