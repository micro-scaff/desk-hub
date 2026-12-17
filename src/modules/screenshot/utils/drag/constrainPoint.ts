import type {
  IPoint,
  IRect
} from "../geometry";
import type {
  IShape
} from "../drawing";

/** 任意方向拖动都使用同一边长。碰到选区边界时同步收缩两个轴。 */
export default function constrainPoint(mark: IShape, point: IPoint, bounds: IRect, shift: boolean): IPoint {
  if (
    mark.region !== "circle" &&
    !(shift && (mark.tool === "rectangle" || mark.tool === "round" || mark.tool === "ellipse" || mark.tool === "lens" || mark.region === "ellipse"))
  ) {
    return point;
  }

  const [
    start
  ] = mark.points;

  const dx = point.x - start.x;

  const dy = point.y - start.y;

  const side = Math.min(
      Math.max(Math.abs(dx), Math.abs(dy)),
      dx < 0 ? start.x - bounds.x : bounds.x + bounds.width - start.x,
      dy < 0 ? start.y - bounds.y : bounds.y + bounds.height - start.y
  );

  return {
    x: start.x + side * (dx < 0 ? -1 : 1),
    y: start.y + side * (dy < 0 ? -1 : 1)
  };
}
