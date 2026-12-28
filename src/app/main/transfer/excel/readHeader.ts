import type ExcelJS from "exceljs";

import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import format from "./format";

/**
 * 校验迁移工作表的版本及列定义，仅接受最新逐行图片格式。
 * @param sheet 来源工作表。
 * @param key 所属数据类别。
 * @returns 文件版本及业务数据列数。
 */
export default function readHeader(sheet: ExcelJS.Worksheet, key: TTransferKey): { version: string;
columns: number; } {
  const schema = format.sheets[key];

  const version = sheet.getCell(1, 2).value;

  if (sheet.getCell(1, 1).value !== "DeskHub" || sheet.getCell(1, 3).value !== key
    || version !== format.version) {
    throw new Error(`${sheet.name}的标识或版本无效，请使用 DeskHub 导出的 Excel 文件。`);
  }

  const header = [
    "记录序号",
    "分段序号",
    ...schema.fields.map(field => {
      return field[1];
    })
  ];

  const columns = header.length;

  if (key !== "settings" && key !== "pets") {
    header.push("图片资源", "图片");
  }

  if (sheet.columnCount > header.length || sheet.model.merges?.length) {
    throw new Error(`${sheet.name}存在额外列或合并单元格。`);
  }

  if (header.some((name, index) => {
    return sheet.getCell(2, index + 1).value !== name;
  })) {
    throw new Error(`${sheet.name}第 2 行表头无效，请保留原有列顺序。`);
  }

  return {
    version,
    columns
  };
}
