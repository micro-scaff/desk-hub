/** 工具面板使用逻辑像素。写入对象时将笔宽按当时的显示比例换算到原图。 */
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
