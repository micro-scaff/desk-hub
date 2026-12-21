import type {
  IPoint
} from "../geometry";
import {
  clamp
} from "../geometry";
import type TAnnotation from "./TAnnotation";
import markBounds from "./markBounds";
import translateMark from "./translateMark";

export default function transformMark(mark: TAnnotation, start: IPoint, p: IPoint, handle?: string): TAnnotation {
  if (!handle) {
    const moved = translateMark(mark, p.x - start.x, p.y - start.y);

    if (mark.tool === "lens" && moved.tool === "lens" && mark.sample) {
      moved.sample = mark.sample;
    }

    return moved;
  }

  const box = markBounds(mark);

  const x = box.x + box.width / 2;

  const y = box.y + box.height / 2;

  if (handle === "rotate") {
    const delta = Math.atan2(p.y - y, p.x - x) - Math.atan2(start.y - y, start.x - x);

    return {
      ...mark,
      angle: Math.round((((mark.angle ?? 0) + (delta * 180) / Math.PI + 540) % 360) - 180)
    };
  }

  if (mark.tool !== "watermark") {
    if (handle === "sample") {
      return {
        ...mark,
        sample: p
      };
    }

    if (handle !== "scale") {
      const points = mark.points.map((prev, index) => {
        return index === Number(handle) ? p : prev;
      });

      return {
        ...mark,
        points
      };
    }
  }

  // 以对象中心缩放，旋转过的控制柄也沿自身对角线移动。
  const ratio = clamp(Math.hypot(p.x - x, p.y - y) / Math.max(1, Math.hypot(start.x - x, start.y - y)), 0.05, 20);

  const scale = ({
    x: px, y: py
  }: IPoint): IPoint => {
    return {
      x: x + (px - x) * ratio,
      y: y + (py - y) * ratio
    };
  };

  if (mark.tool === "watermark") {
    return {
      ...mark,
      bounds: {
        ...scale(box),
        width: box.width * ratio,
        height: box.height * ratio
      }
    };
  }

  return {
    ...mark,
    points: mark.points.map(point => {
      return scale(point);
    }),
    lineWidth: mark.lineWidth * ratio,
    scale: (mark.scale ?? 1) * ratio
  };
}
