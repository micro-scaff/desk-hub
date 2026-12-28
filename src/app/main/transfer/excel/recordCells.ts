import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import cellText from "./cellText";
import format from "./format";

/**
 * 按列定义编码一条记录，并将长文本拆成连续的安全单元格片段。
 * @param record 原始业务记录。
 * @param key 工作表对应的类别。
 * @param row 首个数据行号，用于定位错误。
 * @returns 每个字段对应的分段单元格值。
 */
export default function recordCells(record: object, key: TTransferKey, row: number): (string | number | null)[][] {
  const schema = format.sheets[key];

  return schema.fields.map(([
    property, , type
  ]) => {
    const value: unknown = Reflect.get(record, property);

    if (value === undefined && type === "optional") {
      return [
        null
      ];
    }

    if (type === "boolean" && typeof value === "boolean") {
      return [
        value ? "是" : "否"
      ];
    }

    if (type === "number" && typeof value === "number" && Number.isFinite(value)) {
      return [
        value
      ];
    }

    if ((type !== "text" && type !== "optional") || typeof value !== "string") {
      throw new Error(`${schema.name}第 ${row} 行的字段类型无效：${property}`);
    }

    const chunks: string[] = [];

    const text = cellText(value);

    let start = 0;

    while (start < text.length) {
      let end = Math.min(start + format.chunkSize, text.length);

      // 不拆开代理对或 OOXML 转义串，否则读取时无法无损还原。
      if ((/[\uD800-\uDBFF]/u).test(text.charAt(end - 1))) {
        end--;
      }

      const escape = text.lastIndexOf("_x", end - 1);

      if (escape >= start && escape + 7 > end && (/^_x[\dA-Fa-f]{4}_/u).test(text.slice(escape))) {
        end = escape;
      }

      chunks.push(text.slice(start, end));
      start = end;
    }

    return chunks.length > 0 ? chunks : [
      ""
    ];
  });
}
