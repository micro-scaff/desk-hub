import type {
  IRect
} from "../geometry";
import type TAnnotation from "../drawing/TAnnotation";
import markBounds from "../drawing/markBounds";

/** 在选区和旋转标注各自的两条轴上投影，排除与选区完全分离的标注。 */
export default function overlaps(mark: TAnnotation, box: IRect): boolean {
  const bounds = markBounds(mark);

  const angle = ((mark.angle ?? 0) * Math.PI) / 180;

  const c = Math.cos(angle);

  const s = Math.sin(angle);

  const padding = mark.tool === "watermark" || mark.tool === "text" ? 0 : mark.lineWidth / 2;

  const x = bounds.x + bounds.width / 2 - box.x - box.width / 2;

  const y = bounds.y + bounds.height / 2 - box.y - box.height / 2;

  const w = bounds.width / 2 + padding;

  const h = bounds.height / 2 + padding;

  const u = box.width / 2;

  const v = box.height / 2;

  return (
    Math.abs(x) < u + w * Math.abs(c) + h * Math.abs(s) &&
    Math.abs(y) < v + w * Math.abs(s) + h * Math.abs(c) &&
    Math.abs(x * c + y * s) < w + u * Math.abs(c) + v * Math.abs(s) &&
    Math.abs(y * c - x * s) < h + u * Math.abs(s) + v * Math.abs(c)
  );
}
