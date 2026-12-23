import type {
  IRect
} from "../geometry";

/**
 * 将位图按指定方向绘入目标矩形，不改变后续绘图的坐标系。
 * @param context 目标画布上下文
 * @param image 原始位图
 * @param box 旋转后的目标矩形
 * @param turns 顺时针直角数
 */
export default function drawOriented(context: CanvasRenderingContext2D, image: ImageBitmap | HTMLCanvasElement, box: IRect, turns = 0): void {
  const {
    x, y, width, height
  } = box;

  if (!turns) {
    context.drawImage(image, x, y, width, height);

    return;
  }

  const w = turns % 2 ? height : width;

  const h = turns % 2 ? width : height;

  context.save();
  context.translate(x + width / 2, y + height / 2);
  context.rotate(turns * Math.PI / 2);
  context.drawImage(image, -w / 2, -h / 2, w, h);
  context.restore();
}
