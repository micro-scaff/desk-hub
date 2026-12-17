import type {
  IPoint
} from "../geometry";
import {
  clamp
} from "../geometry";
import type TAnnotation from "./TAnnotation";
import isFreehand from "./isFreehand";
import isLine from "./isLine";
import markBounds from "./markBounds";
import rotatePoint from "./rotatePoint";

function distance(p: IPoint, a: IPoint, b: IPoint): number {
  const dx = b.x - a.x;

  const dy = b.y - a.y;

  const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);

  return Math.hypot(p.x - a.x - t * dx, p.y - a.y - t * dy);
}

/** 在对象局部坐标中判断命中，细笔画保留几像素的点击余量。 */
export default function hitMark(mark: TAnnotation, point: IPoint, margin = 0): boolean {
  const box = markBounds(mark);

  const p = rotatePoint(point, box, -(mark.angle ?? 0));

  const {
    x, y, width, height
  } = box;

  if (mark.tool !== "watermark") {
    if (isFreehand(mark) || isLine(mark.tool)) {
      return mark.points.some((v, i) => {
        return distance(p, v, mark.points[i + 1] ?? v) <= mark.lineWidth / 2 + margin;
      });
    }

    if (mark.tool === "ellipse" || mark.tool === "lens" || mark.tool === "badge" || mark.region === "circle" || mark.region === "ellipse") {
      return Math.hypot((p.x - x - width / 2) / (width / 2 + margin || 1), (p.y - y - height / 2) / (height / 2 + margin || 1)) <= 1;
    }
  }

  return p.x >= x - margin && p.y >= y - margin && p.x <= x + width + margin && p.y <= y + height + margin;
}
