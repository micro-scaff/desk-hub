import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import markdownPaths from "./markdownPaths";

/**
 * 提取一条业务记录实际使用的本地图片，按正文出现顺序去重。
 * @param record 完整业务记录。
 * @param key 所属工具类别。
 * @returns 本条记录引用的图片路径。
 */
export default function recordImagePaths(record: object, key: TTransferKey): string[] {
  const properties: Partial<Record<TTransferKey, string>> = {
    tasks: "description",
    calendar: "subtitle",
    notes: "text"
  };

  const property = properties[key];

  const value: unknown = property ? Reflect.get(record, property) : undefined;

  return typeof value === "string" ? markdownPaths(value) : [];
}
