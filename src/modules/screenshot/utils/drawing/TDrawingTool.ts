/** 图片遮挡随工具携带已解码的图像，使每次拖动都能使用同一份素材。 */
type TDrawingTool = "select" | "rectangle" | "ellipse" | "arrow" | "pen" | "text" | "mosaic" | {
  cover: HTMLCanvasElement;
};

export type { TDrawingTool as default };
