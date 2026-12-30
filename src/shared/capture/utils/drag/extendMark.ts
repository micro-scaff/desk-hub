import type {
  IShape
} from "../drawing";
import type {
  IPoint
} from "../geometry";

/**
 * 为画笔追加轨迹点，其他图形只保留起点和新的终点。
 * @param mark 当前绘制中的图形。
 * @param point 新采样的原图坐标。
 * @returns 更新点列后的图形副本。
 */
export default function extendMark(mark: IShape, point: IPoint): IShape {
  const points = mark.tool === "pen" ? [
    ...mark.points,
    point
  ] : [
    mark.points[0],
    point
  ];

  return {
    ...mark,
    points
  };
}
