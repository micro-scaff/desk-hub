/**
 * 将秒数四舍五入到毫秒，保证字幕时间、列表和预览读数一致。
 * @param seconds 从原片开头计时的秒数。
 * @param digits 小数部分展示的位数。
 * @returns 带小时的时分秒时间码。
 */
export default function formatTime(seconds: number, digits = 3): string {
  const total = Math.round(Math.max(seconds, 0) * 1000);

  const hours = Math.floor(total / 3_600_000);

  const mins = Math.floor(total / 60_000) % 60;

  const secs = Math.floor(total / 1000) % 60;

  const fraction = digits ? `.${String(total % 1000).padStart(3, "0").slice(0, digits)}` : "";

  return [
    hours,
    mins,
    secs
  ].map(value => {
    return String(value).padStart(2, "0");
  }).join(":") + fraction;
}
