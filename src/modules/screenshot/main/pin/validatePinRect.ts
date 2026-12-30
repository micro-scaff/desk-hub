import type {
  IRect
} from "@/shared/utils/geometry";

import type IPinBase from "./IPinBase";

/**
 * 校验贴图选区的整数边界和面积，越界或空选区会抛出错误。
 * @param rect 原图像素坐标中的待校验选区。
 * @param size 贴图底图的像素尺寸。
 * @returns {void} 无返回值。
 */
export default function validatePinRect(rect: IRect, size: IPinBase["size"]): void {
  const {
    x, y, width, height
  } = rect;

  if (
    [
      x,
      y,
      width,
      height
    ].some(v => {
      return !Number.isSafeInteger(v);
    }) ||
    x < 0 ||
    y < 0 ||
    width < 1 ||
    height < 1 ||
    x + width > size.width ||
    y + height > size.height
  ) {
    throw new Error("选区已超出图片范围。");
  }
}
