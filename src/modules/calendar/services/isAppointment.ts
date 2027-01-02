/** 校验日程存档与迁移工作表中的记录。 */
import type {
  IAppointment
} from "../types";
import {
  dateRange,
  titleLimit
} from "../utils";

function isCalendarDate(value: unknown): boolean {
  if (typeof value !== "string" || value < dateRange.min || value > dateRange.max || !(/^\d{4}-\d{2}-\d{2}$/).test(value)) {
    return false;
  }

  // 日期构造器会将 2 月 30 日等日期顺延到下个月。转回原格式核对，避免接受无效日期。
  const date = new Date(value);

  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/**
 * 校验日程的标题长度、正文类型和日期时间。
 * @param value 待校验的日程记录。
 * @returns 记录是否符合日程存档格式。
 */
export default function isAppointment(value: unknown): value is IAppointment {
  if (!value || typeof value !== "object") {
    return false;
  }

  const {
    id, date, title, subtitle, time
  } = value as Partial<IAppointment>;

  const length = typeof title === "string" ? title.trim().length : 0;

  return typeof id === "string" && id.trim().length > 0 &&
    length > 0 && length <= titleLimit &&
    (subtitle === undefined || typeof subtitle === "string") &&
    isCalendarDate(date) &&
    typeof time === "string" && (!time || (/^(?:[01]\d|2[0-3]):[0-5]\d$/).test(time));
}
