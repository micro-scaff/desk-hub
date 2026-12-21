/** 仅保存排版后的 PDF，供预览、选页和反复导出复用。 */
interface IOfficeItem {
  id: string;
  name: string;
  file: File;
  pages: number;
  range: string;
}

export type { IOfficeItem as default };
