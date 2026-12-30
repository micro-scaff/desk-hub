import type {
  IRect
} from "../geometry";
import type TAnnotation from "../drawing/TAnnotation";
import markBounds from "../drawing/markBounds";

/**
 * 沿选区与旋转标注各自的坐标轴比较投影，排除完全位于选区外的标注。
 * @param mark 要检查的标注，按需计入旋转角和笔宽。
 * @param box 可编辑副本保留的原图选区。
 * @returns 标注外框与选区存在重叠时为真。
 */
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
