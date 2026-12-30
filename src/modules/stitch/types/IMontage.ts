/**
 * 拼图的排列方向、像素间距、网格列数、底色和缩放百分比。
 */
interface IMontage {
  direction: "vertical" | "horizontal" | "grid";
  gap: number;
  columns: number;
  background: string;
  scale: number;
}

export type { IMontage as default };
