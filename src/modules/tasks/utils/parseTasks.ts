/** 校验本机及导入工作簿中的待办记录。 */
import type {
  ITask
} from "../types";

/**
 * 截止时间必须包含时分，保留夏令时重复时段需要的偏移量。
 * @param value 存档中的截止时间，空字符串表示未设置。
 * @returns 是否为可解析的日期时间，拒绝纯日期及被自动顺延的日期。
 */
function validDeadline(value: unknown): boolean {
  if (value === "") {
    return true;
  }

  if (typeof value !== "string" || !(/^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-]\d{2}:\d{2})?$/u).test(value)) {
    return false;
  }

  const day = value.slice(0, 10);

  return Number.isFinite(Date.parse(value)) && new Date(day).toISOString().slice(0, 10) === day;
}

/**
 * 校验待办存档，结构损坏时中止读取以防后续覆盖。
 * @param value 从本机或迁移文件读取的待办数据。
 * @returns 校验通过的待办列表，缺少存档时返回空列表。
 */
export default function parseTasks(value: unknown): ITask[] {
  if (value === null) {
    return [];
  }

  const ids = new Set<string>();

  if (
    !Array.isArray(value) ||
    !value.every(item => {
      if (!item || !item.id || typeof item.id !== "string" || ids.has(item.id)) {
        return false;
      }

      ids.add(item.id);

      return typeof item.title === "string" && item.title.trim() &&
        (item.description === undefined || typeof item.description === "string") &&
        typeof item.done === "boolean" && validDeadline(item.due);
    })
  ) {
    throw new Error("待办数据格式有误，请检查本地存档。");
  }

  return value;
}
