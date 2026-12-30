import type {
  IPoint
} from "../geometry";

/**
 * 将框选或套索手势转换为预览和命中检测共用的多边形。
 * @param path 已有的原图坐标序列，首点为手势起点。
 * @param point 当前指针的原图坐标。
 * @param lasso 是否沿自由轨迹选择对象。
 * @returns 追加末点的套索路径，或由起点和末点确定的矩形四角。
 */
export default function selectionPath(path: IPoint[], point: IPoint, lasso: boolean): IPoint[] {
  if (lasso) {
    return [
      ...path,
      point
    ];
  }

  const [
    start
  ] = path;

  return [
    start,
    {
      x: point.x,
      y: start.y
    },
    point,
    {
      x: start.x,
      y: point.y
    }
  ];
}
