import type {
  INote
} from "../types";
import tones from "./tones";

/** 存档格式异常时禁止用空列表覆盖，便于用户恢复原文件。 */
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
