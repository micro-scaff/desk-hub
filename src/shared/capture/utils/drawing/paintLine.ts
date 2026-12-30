import type IShape from "./IShape";
import type {
  IPoint
} from "../geometry";

function lengthFor(shape: IShape, start: IPoint, end: IPoint): number {
  return Math.min((shape.arrowSize ?? 5) * shape.lineWidth, Math.hypot(end.x - start.x, end.y - start.y) * (shape.direction === "both" ? 0.45 : 0.7));
}

/**
 * 截短封闭箭头内的线段，空心三角中不会露出线身。
 * @param shape 包含箭头样式和线宽的标注。
 * @param point 待调整的线段端点。
 * @param neighbor 靠近端点的相邻点。
 * @param hasHead 当前端点是否有箭头。
 * @returns 绘制线身时使用的端点坐标。
 */
function endpoint(shape: IShape, point: IPoint, neighbor: IPoint, hasHead: boolean): IPoint {
  if (!hasHead || !shape.head || shape.head === "open") {
    return point;
  }

  const angle = Math.atan2(neighbor.y - point.y, neighbor.x - point.x);

  const distance = lengthFor(shape, neighbor, point) * Math.cos(0.5);

  return {
    x: point.x + distance * Math.cos(angle),
    y: point.y + distance * Math.sin(angle)
  };
}

function arrow(context: CanvasRenderingContext2D, shape: IShape, start: IPoint, end: IPoint): void {
  const dx = end.x - start.x;

  const dy = end.y - start.y;

  const length = lengthFor(shape, start, end);

  const angle = Math.atan2(dy, dx);

  context.beginPath();
  context.moveTo(end.x, end.y);

  for (const d of [
    -0.5,
    0.5
  ]) {
    context.lineTo(end.x - length * Math.cos(angle + d), end.y - length * Math.sin(angle + d));

    if (!shape.head || shape.head === "open") {
      context.moveTo(end.x, end.y);
    }
  }

  if (shape.head === "filled" || shape.head === "outline") {
    context.closePath();

    if (shape.head === "filled") {
      context.fill();
    }
  }

  context.stroke();
}

/**
 * 沿点列绘制笔迹或折线，按箭头方向和样式调整线身端点。
 * @param context 已设定线型、线宽和颜色的绘图上下文。
 * @param shape 带路径点及可选箭头设置的线条标注。
 * @returns {void} 绘制线身及指定的箭头。
 */
export default function paintLine(context: CanvasRenderingContext2D, shape: IShape): void {
  const {
    points
  } = shape;

  const [
    start
  ] = points;

  const direction = shape.direction ?? (shape.tool === "arrow" ? "end" : "none");

  const first = endpoint(shape, start, points[1] ?? start, direction === "both" || direction === "start");

  const end = points[points.length - 1];

  const last = endpoint(shape, end, points[points.length - 2] ?? end, direction === "both" || direction === "end");

  context.moveTo(first.x, first.y);

  for (let i = 1; i < points.length - 1; i++) {
    context.lineTo(points[i].x, points[i].y);
  }

  context.lineTo(last.x, last.y);
  context.stroke();

  if (points.length < 2 || direction === "none") {
    return;
  }

  context.setLineDash([]);

  if (direction !== "start") {
    arrow(context, shape, points[points.length - 2], points[points.length - 1]);
  }

  if (direction !== "end") {
    arrow(context, shape, points[1], start);
  }
}
