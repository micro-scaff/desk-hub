import type ExcelJS from "exceljs";

import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import format from "./format";
import recordLabel from "./recordLabel";

/** 校验每条记录的图片续行顺序及重复展示的编号、标题，续行不进入正文合并。 */
export default class ImageRows {
  private readonly sheet: ExcelJS.Worksheet;

  private readonly key: TTransferKey;

  private serial = 0;

  private firstRow = 0;

  private record: Record<string, unknown> = {};

  private part = 1;

  private total = 1;

  constructor(sheet: ExcelJS.Worksheet, key: TTransferKey) {
    this.sheet = sheet;
    this.key = key;
  }

  start(serial: number, firstRow: number, record: Record<string, unknown>): void {
    this.serial = serial;
    this.firstRow = firstRow;
    this.record = record;
    this.part = 1;
    this.total = 1;
  }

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

  finish(): void {
    if (this.part !== this.total) {
      throw new Error(`${this.sheet.name}第 ${this.firstRow} 行的图片续行不完整。`);
    }
  }
}
