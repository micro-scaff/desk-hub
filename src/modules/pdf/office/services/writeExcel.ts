import ExcelJS from "exceljs";

import type {
  ITextPage
} from "../../types";

/**
 * 每页生成一个工作表，保留字符串类型以避免长编号与前导零被改写。
 * @param pages 要导出的文本页。
 * @returns Excel 工作簿数据。
 */
export default async function writeExcel(pages: ITextPage[]): Promise<Uint8Array> {
  const book = new ExcelJS.Workbook();

  for (const page of pages) {
    const sheet = book.addWorksheet(`第${page.number}页`);

    sheet.addRows(page.rows);

    const columns = sheet.columns ?? [];

    for (const column of columns) {
      let width = 12;

      column.eachCell?.(cell => {
        const {
          length
        } = cell.text.replaceAll(/\P{ASCII}/gu, "aa");

        width = Math.max(width, Math.min(60, length + 3));
      });
      column.width = width;
      column.alignment = {
        vertical: "middle",
        wrapText: true
      };
    }
  }

  return new Uint8Array(await book.xlsx.writeBuffer());
}
