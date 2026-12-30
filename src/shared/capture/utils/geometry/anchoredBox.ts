import type IRect from "@/shared/utils/geometry/IRect";

/**
 * 调整选区尺寸并保持指定九宫格锚点的位置。
 * @param box 调整前的选区。
 * @param width 目标像素宽度。
 * @param height 目标像素高度。
 * @param anchor 按行从左上到右下排列的锚点编号，范围为 0 到 8。
 * @param image 原图的像素尺寸。
 * @returns 调整后的矩形，尺寸不合法或越界时返回未定义。
 */
export default function anchoredBox(box: IRect, width:number, height:number, anchor:number, image: Pick<IRect, "width" | "height">): IRect | undefined {
  const x = box.x + Math.round((box.width - width) * (anchor % 3) / 2);

  const y = box.y + Math.round((box.height - height) * Math.floor(anchor / 3) / 2);

  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width < 1 || height < 1 ||
    x < 0 || y < 0 || x + width > image.width || y + height > image.height) {
    return;
  }

  return {
    x,
    y,
    width,
    height
  };
}
