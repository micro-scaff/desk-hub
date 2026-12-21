import type {
  IShape
} from "../drawing";
import type {
  IPoint
} from "../geometry";

/** 画笔保留所有经过的点，其他图形只需记录起点与当前终点。 */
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
