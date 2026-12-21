import type ICell from "./ICell";

/** 允许导出工具分别指定扫描页和带文本层页面的列布局。 */
interface ITextLayout {
  split: (line: string) => string[];
  columns: (lines: ICell[][]) => string[][];
}

export type { ITextLayout as default };
