import ExcelJS from "exceljs";

/** 在真实工作簿上模拟用户修改，重新序列化后验证导入行为。 */
export default async function editWorkbook(data, edit) {
  const book = new ExcelJS.Workbook();

  await book.xlsx.load(Buffer.from(data));
  await edit(book);

  return new Uint8Array(await book.xlsx.writeBuffer());
}
