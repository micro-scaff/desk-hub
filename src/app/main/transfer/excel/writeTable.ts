import type ExcelJS from "exceljs";

import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import format from "./format";
import type IImagePlacement from "./IImagePlacement";
import recordCells from "./recordCells";
import writeRecordImages from "./writeRecordImages";

/**
 * 写入业务数据、正文分段及图片续行，返回与记录逐行对应的原图位置。
 * @param book 目标工作簿。
 * @param key 数据类别。
 * @param records 已展开的完整记录。
 * @param available 本类别携带的图片路径。
 * @returns 所有图片在当前工作表中的位置。
 */
export default function writeTable(book: ExcelJS.Workbook, key: TTransferKey, records: object[], available: ReadonlySet<string> = new Set()): IImagePlacement[] {
  const schema = format.sheets[key];

  const pictures = key !== "settings" && key !== "pets";

  const sheet = book.addWorksheet(schema.name);

  const placements: IImagePlacement[] = [];

  sheet.addRow([
    "DeskHub",
    format.version,
    key
  ]);
  sheet.addRow([
    "记录序号",
    "分段序号",
    ...schema.fields.map(field => {
      return field[1];
    }),
    ...(pictures ? [
      "图片资源",
      "图片"
    ] : [])
  ]);
  sheet.views = [
    {
      state: "frozen",
      ySplit: 2
    }
  ];

  for (const [
    index,
    record
  ] of records.entries()) {
    const firstRow = sheet.rowCount + 1;

    const fields = recordCells(record, key, firstRow);

    const count = Math.max(...fields.map(values => {
      return values.length;
    }));

    for (let part = 0; part < count; part++) {
      sheet.addRow([
        index + 1,
        `${part + 1}/${count}`,
        ...fields.map(values => {
          return values[part] ?? null;
        })
      ]);
    }

    placements.push(...writeRecordImages(sheet, key, record, index + 1, firstRow, available));
  }

  sheet.getRow(1).font = {
    color: {
      argb: "FF64748B"
    }
  };
  sheet.getRow(2).font = {
    bold: true
  };

  for (const [
    index,
    column
  ] of sheet.columns.entries()) {
    column.width = index < 2 ? 12 : 28;
    column.alignment = {
      vertical: "top",
      wrapText: true
    };

    if (index >= 2 && schema.fields[index - 2]?.[2] !== "number") {
      column.numFmt = "@";
    }
  }

  if (pictures) {
    sheet.getColumn(schema.fields.length + 3).width = 38;
    sheet.getColumn(schema.fields.length + 4).width = 32;
  }

  return placements;
}
