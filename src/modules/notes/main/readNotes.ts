/** 读取完整便签存档，避免覆盖格式损坏的数据。 */
import {
  readData
} from "@/platform/storage";

import type {
  INote
} from "../types";
import {
  validNotes
} from "../utils";

/**
 * 为当前请求读取并校验最新存档，不跨请求缓存。
 * @returns 便签记录，尚未保存时返回空列表。
 */
export default function readNotes(): INote[] {
  const items = readData("notes") ?? [];

  if (!validNotes(items)) {
    throw new Error("便签存档格式有误，请检查本地数据。");
  }

  return items;
}
