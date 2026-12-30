/**
 * 按北京时间取得当天日期，避免受设备所在时区影响。
 * @returns 与日程存档一致的 YYYY-MM-DD 日期字符串。
 */
export default function chinaToday(): string {
  return new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Shanghai"
  });
}
