import type {
  IPoint
} from "../geometry";

/** 框选和套索均转为原图坐标的多边形，供选中判定与预览共用。 */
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
