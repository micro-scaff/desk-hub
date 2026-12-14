/** 始终按北京时间判断今天，使用 sv-SE 生成与日程一致的 YYYY-MM-DD 日期。 */
export default function chinaToday(): string {
  return new Date().toLocaleDateString("sv-SE", {
    timeZone: "Asia/Shanghai"
  });
}
