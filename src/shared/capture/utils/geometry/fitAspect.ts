import type {
  IRect,
  IPoint
} from "@/shared/utils/geometry";

/**
 * 按固定宽高比约束选区，拖角时锚定对角，拖边时锚定对侧边中点。
 * @param box 新建选区的起点或调整前的矩形。
 * @param point 当前指针的原图坐标。
 * @param image 限制选区范围的原图边界。
 * @param ratio 选区宽度与高度的比值。
 * @param direction 当前拖动的边或角，省略时从起点新建选区。
 * @returns 限制在图像内并按像素取整的选区矩形。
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
