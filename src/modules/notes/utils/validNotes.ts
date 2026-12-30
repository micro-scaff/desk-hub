import type {
  INote
} from "../types";
import tones from "./tones";

/**
 * 校验便签列表中的记录和编号，防止写入时覆盖损坏的存档。
 * @param value 从本机或迁移文件读取的待校验数据。
 * @returns 是否为记录有效且编号唯一的便签列表。
 */
export default function validNotes(value: unknown): value is INote[] {
  if (!Array.isArray(value)) {
    return false;
  }

  const ids = new Set<string>();

  return value.every(item => {
    if (!item || typeof item.id !== "string" || !item.id || ids.has(item.id)) {
      return false;
    }

    ids.add(item.id);

    return typeof item.text === "string" && Number.isSafeInteger(item.tone) && item.tone >= 0 && item.tone < tones.length && typeof item.pinned === "boolean" && Number.isFinite(item.modified);
  });
}
