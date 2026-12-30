import getCanvasContext from "./getCanvasContext";

/**
 * 校验宽高与像素总量后创建画布，避免超出浏览器限制导致导出空白。
 * @param width 目标像素宽度。
 * @param height 目标像素高度。
 * @param background 可选的填充底色，省略时保留透明背景。
 * @returns 按指定尺寸和底色创建的画布。
 */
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
