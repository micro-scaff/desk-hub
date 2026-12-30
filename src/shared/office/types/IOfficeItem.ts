/**
 * 复用原始 PDF 或 Office 排版生成的 PDF，单独保留每份文档的选页范围。
 */
interface IOfficeItem {
  id: string;
  name: string;
  file: File;
  pages: number;
  range: string;
}

export type { IOfficeItem as default };
