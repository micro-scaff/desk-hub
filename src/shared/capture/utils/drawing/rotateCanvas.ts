import type {
  IRect
} from "../geometry";

/**
 * 绕标注边界的中心旋转后续绘制使用的坐标系。
 * @param context 需要变换的二维绘图上下文。
 * @param box 确定旋转中心的标注边界。
 * @param degrees 顺时针旋转角度，默认不旋转。
 * @returns {void} 直接更新当前画布变换。
 */
export default function rotateCanvas(context: CanvasRenderingContext2D, box: IRect, degrees = 0): void {
  if (!degrees) {
    return;
  }

  const x = box.x + box.width / 2;

  const y = box.y + box.height / 2;

  context.translate(x, y);
  context.rotate((degrees * Math.PI) / 180);
  context.translate(-x, -y);
}
