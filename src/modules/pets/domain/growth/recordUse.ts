/** 按本地日期累计有效使用次数与达标日。 */
import type {
  IPetUsage
} from "../../types";
import localDate from "../../utils/date/localDate";
import petRules from "../../config/petRules";

/**
 * 累计一次已成功的操作。达标日只记日期，不记录工具、内容或操作时间。
 * @param usage 当前共享的使用进度。
 * @param now 操作成功的时间戳，单位为毫秒。
 * @returns 已达标时复用原记录，其他情况返回更新后的进度。
 */
export default function recordUse(usage: IPetUsage, now: number): IPetUsage {
  const date = localDate(now);

  if (usage.days.includes(date)) {
    return usage;
  }

  const count = usage.pending?.date === date ? usage.pending.count + 1 : 1;

  if (count >= petRules.usage.minDailyUses) {
    return {
      days: [
        ...usage.days,
        date
      ]
    };
  }

  return {
    days: usage.days,
    pending: {
      date,
      count
    }
  };
}
