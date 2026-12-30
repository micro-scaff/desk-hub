import localDeadline from "./localDeadline";

/**
 * 短时提醒按实际经过的分钟推算，明早固定为本地日历的次日九点。
 * @param preset 快捷时间选项。
 * @param now 当前时间戳，单位为毫秒。
 * @returns 分钟精度的截止时间。
 */
export default function quickDeadline(preset: "15 分钟后" | "1 小时后" | "明天 09:00", now: number): string {
  const date = new Date(now);

  if (preset === "明天 09:00") {
    date.setDate(date.getDate() + 1);
    date.setHours(9, 0, 0, 0);
  } else {
    date.setTime(now + (preset === "15 分钟后" ? 15 : 60) * 60_000);
  }

  return localDeadline(date);
}
