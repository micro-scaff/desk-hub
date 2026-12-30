import type {
  IPoint,
  IRect
} from "../geometry";

/**
 * 将一个点绕指定矩形的中心旋转，供绘制和反向命中检测使用。
 * @param p 待变换的点。
 * @param box 确定旋转中心的矩形。
 * @param degrees 顺时针旋转角度，负值表示逆时针。
 * @returns 旋转后的坐标，角度为零时返回原点对象。
 */
export default function rotatePoint(p: IPoint, box: IRect, degrees = 0): IPoint {
  if (!degrees) {
    return p;
  }

  const theta = (degrees * Math.PI) / 180;

  const x = box.x + box.width / 2;

  const y = box.y + box.height / 2;

  const c = Math.cos(theta);

  const s = Math.sin(theta);

  return {
    x: x + (p.x - x) * c - (p.y - y) * s,
    y: y + (p.x - x) * s + (p.y - y) * c
  };
}
