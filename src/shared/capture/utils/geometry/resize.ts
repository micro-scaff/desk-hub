import type IPoint from "@/shared/utils/geometry/IPoint";
import type IRect from "@/shared/utils/geometry/IRect";

import rectangle from "./rectangle";

/**
 * 移动手柄对应的边，拖过对边时重新确定矩形左上角。
 * @param box 调整前的矩形。
 * @param direction 手柄方向，由表示上、下、左、右的 n、s、w、e 组合而成。
 * @param point 手柄当前的原图坐标。
 * @returns 移动对应边后的矩形。
 */
export default function resize(box: IRect, direction: string, point: IPoint): IRect {
  const {
    x, y, width, height
  } = box;

  const left = direction.includes("w") ? point.x : x;

  const top = direction.includes("n") ? point.y : y;

  const right = direction.includes("e") ? point.x : x + width;

  const bottom = direction.includes("s") ? point.y : y + height;

  return rectangle({
    x: left,
    y: top
  }, {
    x: right,
    y: bottom
  });
}
