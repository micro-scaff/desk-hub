/**
 * 按字段类型读取并拼接单元格，区分可选正文缺省和明确的空文本。
 * @param value 当前单元格的原始值。
 * @param type 字段定义中的类型。
 * @param previous 此记录已读取的前段值。
 * @param first 当前是否为首段。
 * @param location 工作表、行号及列名。
 * @returns 还原后的字段值，缺省的可选文本返回 undefined。
 */
export default function readField(value: unknown, type: string, previous: unknown, first: boolean, location: string): unknown {
  if (!first && (type === "number" || type === "boolean")) {
    if (value !== null) {
      throw new Error(`${location}的续行不能重复填写。`);
    }

    return previous;
  }

  if (type === "number") {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      throw new TypeError(`${location}必须是数字。`);
    }

    return value;
  }

  if (type === "boolean") {
    if (value !== "是" && value !== "否") {
      throw new Error(`${location}必须填写“是”或“否”。`);
    }

    return value === "是";
  }

  if (value !== null && typeof value !== "string") {
    throw new Error(`${location}必须是文本。`);
  }

  if (first) {
    return value === null && type === "optional" ? undefined : value ?? "";
  }

  if (value === null) {
    return previous;
  }

  if (previous === undefined) {
    throw new Error(`${location}缺少首段。`);
  }

  return String(previous) + value;
}
