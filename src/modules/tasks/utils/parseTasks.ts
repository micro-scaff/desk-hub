import type {
  ITask
} from "../types";

/** 缺失存档视为首次使用，结构错误时保留原文件并阻止继续保存。 */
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
