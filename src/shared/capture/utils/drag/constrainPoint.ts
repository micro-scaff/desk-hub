import type {
  IPoint,
  IRect
} from "../geometry";
import type {
  IShape
} from "../drawing";

/**
 * 为圆形区域或按住 Shift 绘制的等宽高图形约束终点，触及边界时两轴同步收缩。
 * @param mark 包含起点、工具类型和区域形状的当前标注。
 * @param point 指针在原图上的当前坐标。
 * @param bounds 允许绘制的选区边界。
 * @param shift 本次移动时是否按下 Shift 键。
 * @returns 约束后的终点，无需限制长宽比时返回原坐标。
 */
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
