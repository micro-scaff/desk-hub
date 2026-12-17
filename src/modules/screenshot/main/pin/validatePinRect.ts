import type {
  IRect
} from "@/shared/utils/geometry";

import type IPinBase from "./IPinBase";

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
