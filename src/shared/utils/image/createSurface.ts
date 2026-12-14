import getCanvasContext from "./getCanvasContext";

/** 合成结果也受画布尺寸限制，避免拼成长图后导出空白文件。 */
export default function createSurface(width: number, height: number, background?: string): HTMLCanvasElement {
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || Math.min(width, height) < 1) {
    throw new Error("请填写有效的图片宽高。");
  }

  if (Math.max(width, height) > 16_384 || width * height > 40_000_000) {
    throw new Error("输出图片过大，请减少图片数量或缩小尺寸。");
  }

  const canvas = document.createElement("canvas");

  canvas.width = width;
  canvas.height = height;

  if (background) {
    const context = getCanvasContext(canvas);

    context.fillStyle = background;
    context.fillRect(0, 0, width, height);
  }

  return canvas;
}
