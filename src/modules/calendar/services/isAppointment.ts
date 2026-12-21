import type {
  IAppointment
} from "../types";
import {
  dateRange
} from "../utils";

function isCalendarDate(value: unknown): boolean {
  if (typeof value !== "string" || value < dateRange.min || value > dateRange.max || !(/^\d{4}-\d{2}-\d{2}$/).test(value)) {
    return false;
  }

  // 日期构造器会将 2 月 30 日等日期顺延到下个月。转回原格式核对，避免接受无效日期。
  const date = new Date(value);

  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

/** 读取和提交时都要校验存档结构，新增和修改的标题限制在保存时检查。 */
export default function isAppointment(value: unknown): value is IAppointment {
  if (!value || typeof value !== "object") {
    return false;
  }

  const {
    id, date, title, subtitle, time
  } = value as Partial<IAppointment>;

  return typeof id === "string" && id.trim().length > 0 &&
    typeof title === "string" && (subtitle === undefined || typeof subtitle === "string") &&
    isCalendarDate(date) &&
    typeof time === "string" && (!time || (/^(?:[01]\d|2[0-3]):[0-5]\d$/).test(time));
}
