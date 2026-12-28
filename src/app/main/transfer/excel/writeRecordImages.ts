import type ExcelJS from "exceljs";

import type {
  TTransferKey
} from "@/shared/contracts/transfer";

import recordImagePaths from "../images/recordImagePaths";
import cellText from "./cellText";
import format from "./format";
import type IImagePlacement from "./IImagePlacement";
import recordLabel from "./recordLabel";

/**
 * 首张图片与数据首行对齐，其余图片创建带编号和标题的续行。
 * @param sheet 目标工作表。
 * @param key 数据类别。
 * @param record 完整业务记录。
 * @param serial 记录序号。
 * @param firstRow 记录首个数据行。
 * @param available 本类别实际携带的原图路径。
 * @returns 每张图片的精确显示位置。
 */
export default function writeRecordImages(
    sheet: ExcelJS.Worksheet, key: TTransferKey, record: object,
    serial: number, firstRow: number, available: ReadonlySet<string>
): IImagePlacement[] {
  const paths = recordImagePaths(record, key).filter(path => {
    return available.has(path);
  });

  const schema = format.sheets[key];

  return paths.map((path, index) => {
    const row = index === 0 ? sheet.getRow(firstRow) : sheet.addRow([
      serial,
      `图片 ${index + 1}/${paths.length}`,
      ...schema.fields.map(([
        property
      ]) => {
        const value: unknown = Reflect.get(record, property);

        return (property === "id" || property === "title") && typeof value === "string" ? cellText(recordLabel(value)) : null;
      })
    ]);

    row.getCell(schema.fields.length + 3).value = path;
    row.height = 108;

    return {
      key,
      path,
      row: row.number
    };
  });
}
