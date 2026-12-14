/** 画布资源耗尽时浏览器可能返回空值，在绘制前统一提示。 */
export default function getCanvasContext(canvas: HTMLCanvasElement, options?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D {
  const context = canvas.getContext("2d", options);

  if (!context) {
    throw new Error("无法创建画布，请缩小图片后重试。");
  }

  return context;
}
