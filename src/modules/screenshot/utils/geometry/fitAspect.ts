import type {
  IRect,
  IPoint
} from "@/shared/utils/geometry";

/** 锁定比例拖角时以对角点为锚，拖边时以对侧边的中点为锚。
 * 在原图坐标中先约束尺寸，最后只取整一次，避免连续拖拽积累误差。
 */
export default function fitAspect(box: IRect | IPoint, point: IPoint, image: IRect, ratio: number, direction?: string): IRect {
  const horizontal = !direction || (/[we]/).test(direction);

  const vertical = !direction || (/[ns]/).test(direction);

  const x = box.x + ("width" in box ? box.width * (horizontal ? Number(direction?.includes("w")) : 0.5) : 0);

  const y = box.y + ("height" in box ? box.height * (vertical ? Number(direction?.includes("n")) : 0.5) : 0);

  const dx = point.x - x;

  const dy = point.y - y;

  const maxWidth = horizontal ? (dx < 0 ? x : image.width - x) : 2 * Math.min(x, image.width - x);

  const maxHeight = vertical ? (dy < 0 ? y : image.height - y) : 2 * Math.min(y, image.height - y);

  const desired = Math.max(horizontal ? Math.abs(dx) : 0, vertical ? Math.abs(dy) * ratio : 0);

  const size = Math.min(desired, maxWidth, maxHeight * ratio);

  const width = Math.round(size);

  const height = Math.round(size / ratio);

  return {
    x: Math.round(x - (horizontal ? Number(dx < 0) : 0.5) * width),
    y: Math.round(y - (vertical ? Number(dy < 0) : 0.5) * height),
    width,
    height
  };
}
