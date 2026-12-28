import type ExcelJS from "exceljs";

import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import format from "./format";
import ImageRows from "./ImageRows";
import readHeader from "./readHeader";
import type TRecordRows from "./TRecordRows";
import readField from "./readField";

/**
 * 校验表头、单元格类型和分段顺序，在原始行位置报告记录错误。
 * @param sheet 来源工作表。
 * @param key 数据类别。
 * @param validate 单条业务记录的校验器。
 * @param rows 可选的 Excel 行号到业务记录的归属映射。
 * @returns 按原顺序还原的记录。
 */
export default function readTable(
    sheet: ExcelJS.Worksheet,
    key: TTransferKey,
    validate?: (record: Record<string, unknown>) => void,
    rows?: TRecordRows
): Record<string, unknown>[] {
  const {
    version, columns
  } = readHeader(sheet, key);

  const schema = format.sheets[key];

  const pictures = new ImageRows(sheet, key);

  const cell = (row: number, column: number): ExcelJS.CellValue => {
    const {
      value
    } = sheet.getCell(row, column);

    if (value !== null && ![
      "string",
      "number",
      "boolean"
    ].includes(typeof value)) {
      throw new Error(`${sheet.name}第 ${row} 行第 ${column} 列必须是普通值，不能包含公式、日期对象或链接。`);
    }

    return value;
  };

  const records: Record<string, unknown>[] = [];

  let current: Record<string, unknown> | undefined;

  let serial = 0;

  let segment = 0;

  let firstRow = 0;

  let expected = 0;

  function finish(): void {
    if (!current) {
      return;
    }

    if (segment !== expected) {
      throw new Error(`${sheet.name}第 ${firstRow} 行的文本分段不完整。`);
    }

    pictures.finish();

    try {
      validate?.(current);
    } catch (error) {
      throw new Error(`${sheet.name}第 ${firstRow} 行：${error instanceof Error ? error.message : "记录无效"}`, {
        cause: error
      });
    }

    records.push(current);
  }

  for (let row = 3; row <= sheet.rowCount; row++) {
    if (Array.from({
      length: columns
    }, (_value, index) => {
      return sheet.getCell(row, index + 1).value;
    }).every(value => {
      return value === null;
    })) {
      continue;
    }

    const id = cell(row, 1);

    const parts = cell(row, 2);

    if (version === format.version && typeof parts === "string" && parts.startsWith("图片 ")) {
      if (!current || segment !== expected) {
        throw new Error(`${sheet.name}第 ${row} 行的图片续行缺少完整业务记录。`);
      }

      pictures.read(row);
      rows?.set(row, current);

      continue;
    }

    const match = typeof parts === "string" ? (/^(\d+)\/(\d+)$/u).exec(parts) : null;

    const part = match ? Number(match[1]) : 0;

    const total = match ? Number(match[2]) : 0;

    if (part === 1 && typeof id === "number" && Number.isSafeInteger(id) && id > serial) {
      finish();
      current = {};
      serial = id;
      segment = 0;
      firstRow = row;
      expected = total;
      pictures.start(serial, firstRow, current);
    }

    if (!current || id !== serial || part !== segment + 1 || total !== expected || total < part) {
      throw new Error(`${sheet.name}第 ${row} 行的记录序号或分段序号不连续。`);
    }

    segment++;

    for (const [
      index,
      [
        property,
        label,
        type
      ]
    ] of schema.fields.entries()) {
      const value = readField(cell(row, index + 3), type, current[property], segment === 1, `${sheet.name}第 ${row} 行的${label}`);

      if (value !== undefined) {
        current[property] = value;
      }
    }

    rows?.set(row, current);
  }

  finish();

  return records;
}
