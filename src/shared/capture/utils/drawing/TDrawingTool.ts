/**
 * 截图编辑器可选择的裁剪、对象选择和绘图工具，图片遮挡工具同时携带素材画布。
 */
type TDrawingTool =
  | "select"
  | "object"
  | "lasso"
  | "rectangle"
  | "round"
  | "ellipse"
  | "line"
  | "polyline"
  | "arrow"
  | "pen"
  | "marker"
  | "text"
  | "badge"
  | "lens"
  | "mosaic"
  | "blur"
  | "eraser"
  | { cover: HTMLCanvasElement };

export type { TDrawingTool as default };
