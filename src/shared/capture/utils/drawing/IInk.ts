/**
 * 标注的颜色、笔宽、透明度与工具专属样式。面板使用逻辑像素，写入标注时将笔宽换算到原图。
 */
interface IInk {
  color: string;
  lineWidth: number;
  opacity?: number;
  dash?: "solid" | "dash" | "dot";
  region?: "free" | "rectangle" | "ellipse" | "circle";
  radius?: number;
  zoom?: number;
  intensity?: number;
  head?: "open" | "filled" | "outline";
  direction?: "end" | "start" | "both" | "none";
  arrowSize?: number;
  fontSize?: number;
  background?: string;
  backgroundOpacity?: number;
  padding?: number;
  outline?: string;
  outlineWidth?: number;
  counter?: number;
  angle?: number;
}

export type { IInk as default };
