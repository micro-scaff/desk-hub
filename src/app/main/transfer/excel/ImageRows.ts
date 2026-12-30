import type ExcelJS from "exceljs";

import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import format from "./format";
import recordLabel from "./recordLabel";

/**
 * 校验每条记录的图片续行顺序及重复展示的编号、标题，续行不进入正文合并。
 */
export default class ImageRows {
  private readonly sheet: ExcelJS.Worksheet;

  private readonly key: TTransferKey;

  private serial = 0;

  private firstRow = 0;

  private record: Record<string, unknown> = {};

  private part = 1;

  private total = 1;

  /**
   * 为指定类别的工作表创建图片续行校验器。
   * @param sheet 待检查的工作表。
   * @param key 该表对应的存档类别。
   */
  constructor(sheet: ExcelJS.Worksheet, key: TTransferKey) {
    this.sheet = sheet;
    this.key = key;
  }

  /**
   * 切换到下一条业务记录并重置图片计数。
   * @param serial 记录在工作表中的序号。
   * @param firstRow 正文所在的行号。
   * @param record 用于核对续行编号和标题的原始记录。
   * @returns {void} 无返回值。
   */
  start(serial: number, firstRow: number, record: Record<string, unknown>): void {
    this.serial = serial;
    this.firstRow = firstRow;
    this.record = record;
    this.part = 1;
    this.total = 1;
  }

  /**
   * 核对图片续行的所属记录、序号及总数，发现不一致时抛出错误。
   * @param row 当前续行在工作表中的行号。
   * @returns {void} 无返回值。
   */
  read(row: number): void {
    const {
      sheet
    } = this;

    const label = sheet.getCell(row, 2).value;

    const match = typeof label === "string" ? (/^图片 ([1-9]\d*)\/([1-9]\d*)$/u).exec(label) : null;

    const part = match ? Number(match[1]) : 0;

    const total = match ? Number(match[2]) : 0;

    const {
      fields
    } = format.sheets[this.key];

    if (this.key === "settings" || this.key === "pets" || sheet.getCell(row, 1).value !== this.serial
      || part !== this.part + 1 || total < part || (this.total > 1 && total !== this.total)
      || typeof sheet.getCell(this.firstRow, fields.length + 3).value !== "string"
      || typeof sheet.getCell(row, fields.length + 3).value !== "string") {
      throw new Error(`${sheet.name}第 ${row} 行的图片续行序号或所属记录无效。`);
    }

    for (const [
      index,
      [
        property
      ]
    ] of fields.entries()) {
      const source = this.record[property];

      const expected = (property === "id" || property === "title") && typeof source === "string" ? recordLabel(source) : null;

      if (sheet.getCell(row, index + 3).value !== expected) {
        throw new Error(`${sheet.name}第 ${row} 行的图片续行编号、标题或其他字段与所属记录不符。`);
      }
    }

    this.part = part;
    this.total = total;
  }

  /**
   * 检查当前记录的图片续行是否完整，缺行时抛出错误。
   * @returns {void} 无返回值。
   */
  finish(): void {
    if (this.part !== this.total) {
      throw new Error(`${this.sheet.name}第 ${this.firstRow} 行的图片续行不完整。`);
    }
  }
}
