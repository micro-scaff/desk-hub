import type {
  IRect
} from "../geometry";

/**
 * 先铺不透明底色遮住原文，再将图片素材等比居中裁切并铺满矩形。
 * @param context 目标画布的绘图上下文。
 * @param box 需要遮挡的矩形区域。
 * @param image 用作遮挡图案的素材画布。
 * @returns {void} 直接覆盖目标区域，区域为空时跳过。
 */
export default function paintCover(context: CanvasRenderingContext2D, box: IRect, image: HTMLCanvasElement): void {
  const {
    x, y, width, height
  } = box;

  if (!width || !height) {
    return;
  }

  const scale = Math.max(width / image.width, height / image.height);

  const sw = width / scale;

  const sh = height / scale;

  context.save();
  context.fillStyle = "#ffffff";
  context.fillRect(x, y, width, height);
  context.drawImage(image, (image.width - sw) / 2, (image.height - sh) / 2, sw, sh, x, y, width, height);
  context.restore();
}
