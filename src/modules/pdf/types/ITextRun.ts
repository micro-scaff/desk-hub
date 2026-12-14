/** 统一转换为朝下增长的页面坐标，便于按基线分行。 */
interface ITextRun {
  text: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export type { ITextRun as default };
