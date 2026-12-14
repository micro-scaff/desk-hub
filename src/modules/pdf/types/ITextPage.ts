/** 每行区分单元格，普通文字导出时再用制表符连接。 */
interface ITextPage {
  number: number;
  rows: string[][];
  scanned: boolean;
}

export type { ITextPage as default };
