import type {
  IRect
} from "../geometry";
import type TAnnotation from "./TAnnotation";
import textMetrics from "./textMetrics";
import isFreehand from "./isFreehand";

/**
 * 计算尚未应用旋转的标注边界，文字计入内边距，手绘笔迹计入笔宽。
 * @param mark 待测量的图形、文字、序号或水印。
 * @returns 原图坐标系下的标注边界矩形。
 */
export default function markBounds(mark: TAnnotation): IRect {
  if (mark.tool === "watermark") {
    return mark.bounds;
  }

  const [
    first
  ] = mark.points;

  const {
    x, y
  } = first;

  if (mark.tool === "text") {
    const {
      width, height
    } = textMetrics(mark);

    return {
      x,
      y,
      width,
      height
    };
  }

  if (mark.tool === "badge") {
    const radius = (mark.fontSize ?? 18) * (mark.scale ?? 1) * Math.max(0.8, String(mark.counter ?? 1).length * 0.35);

    return {
      x: x - radius,
      y: y - radius,
      width: radius * 2,
      height: radius * 2
    };
  }

  let left = x;

  let top = y;

  let right = x;

  let bottom = y;

  for (const p of mark.points) {
    left = Math.min(left, p.x);
    right = Math.max(right, p.x);
    top = Math.min(top, p.y);
    bottom = Math.max(bottom, p.y);
  }

  if (mark.region === "circle") {
    const side = Math.min(right - left, bottom - top);

    return {
      x: (left + right - side) / 2,
      y: (top + bottom - side) / 2,
      width: side,
      height: side
    };
  }

  const extra = isFreehand(mark) ? mark.lineWidth / 2 : 0;

  return {
    x: left - extra,
    y: top - extra,
    width: right - left + extra * 2,
    height: bottom - top + extra * 2
  };
}
