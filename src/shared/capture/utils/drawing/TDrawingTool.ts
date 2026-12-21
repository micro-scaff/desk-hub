/** 每个可绘制工具对应一种对象，裁剪框与对象选择互不影响。 */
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
