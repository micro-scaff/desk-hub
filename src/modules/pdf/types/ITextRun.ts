/**
 * 按从上到下的页面坐标表示文字片段，便于按基线分行。
 */
interface ITextRun {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type { ITextRun as default };
