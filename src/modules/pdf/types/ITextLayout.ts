import type ICell from "./ICell";

/**
 * 分别指定扫描页和带文本层页面的列布局。
 */
interface ITextLayout {

  /**
   * 将扫描页识别出的单行文字拆分成单元格。
   * @param line 文字识别结果中的一行，不含换行符。
   * @returns 按列顺序排列的单元格文本。
   */
  split: (line: string) => string[];

  /**
   * 根据 PDF 文本层中的横坐标对齐各行的单元格。
   * @param lines 按阅读顺序分行的文本单元格及其位置。
   * @returns 按行和列组织的二维文本表。
   */
  columns: (lines: ICell[][]) => string[][];
}

export type { ITextLayout as default };
