import type {
  IRect
} from "../geometry";

/** 先用不透明底色覆盖目标区域，避免透明图片透出原文，再居中裁切素材铺满矩形。 */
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
