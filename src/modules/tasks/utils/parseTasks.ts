import type {
  ITask
} from "../types";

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
        typeof item.done === "boolean" && typeof item.due === "string" &&
        (!item.due || Number.isFinite(Date.parse(item.due)));
    })
  ) {
    throw new Error("待办数据格式有误，请检查本地存档。");
  }

  return value;
}
