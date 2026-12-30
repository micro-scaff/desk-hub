/**
 * 获取二维绘图上下文，浏览器无法分配资源时给出缩小图片的提示。
 * @param canvas 需要绘制或读取像素的画布。
 * @param options 传给浏览器的上下文配置，例如频繁读取像素的提示。
 * @returns 可用于后续绘制的二维上下文。
 */
export default function getCanvasContext(canvas: HTMLCanvasElement, options?: CanvasRenderingContext2DSettings): CanvasRenderingContext2D {
  const context = canvas.getContext("2d", options);

  if (!context) {
    throw new Error("无法创建画布，请缩小图片后重试。");
  }

  return context;
}
