import type {
  IPetUsage
} from "../types";
import petRules from "./petRules";

/**
 * 逐个检查日历键，拒绝被自动进位的无效日期。
 * @param value 待校验的日期。
 * @returns 是否合法。
 */
function valid(value: unknown): value is string {
  if (typeof value !== "string" || !(/^\d{4}-\d{2}-\d{2}$/u).test(value)) {
    return false;
  }

  const date = new Date(value);

  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * 校验并去重达标日期，拒绝无效的未达标计次。
 * @param usage 存档内的进度，旧版未提供。
 * @returns 清理后的进度。
 */
export default function parseUsage(usage?: IPetUsage): IPetUsage {
  if (usage === undefined) {
    return {
      days: []
    };
  }

  if (!Array.isArray(usage?.days) || !usage.days.every(valid)) {
    throw new Error("宠物存档中的达标日期无效。");
  }

  const days = [
    ...new Set(usage.days)
  ];

  const {
    pending
  } = usage;

  if (pending === undefined) {
    return {
      days
    };
  }

  if (!valid(pending?.date) || !Number.isSafeInteger(pending.count)
    || pending.count < 1 || pending.count >= petRules.usage.minDailyUses) {
    throw new Error("宠物存档中的使用次数无效。");
  }

  return days.includes(pending.date) ? {
    days
  } : {
    days,
    pending: {
      date: pending.date,
      count: pending.count
    }
  };
}
