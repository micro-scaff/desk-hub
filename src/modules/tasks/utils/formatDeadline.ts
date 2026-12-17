/** 按本地年月日计算天数差，避免夏令时切换导致一天不足或超过 24 小时。 */
function calendarDay(date: Date): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
}

export default function formatDeadline(due: string, now: number): string {
  if (!due) {
    return "";
  }

  const date = new Date(due);

  const today = new Date(now);

  const relative = [
    "昨天",
    "今天",
    "明天"
  ][calendarDay(date) - calendarDay(today) + 1];

  const year = date.getFullYear() === today.getFullYear() ? "" : `${date.getFullYear()}年`;

  const day = relative ?? `${year}${date.getMonth() + 1}月${date.getDate()}日`;

  const hours = String(date.getHours()).padStart(2, "0");

  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${day} ${hours}:${minutes}`;
}
