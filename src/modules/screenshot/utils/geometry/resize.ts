import type IPoint from "@/shared/utils/geometry/IPoint";
import type IRect from "@/shared/utils/geometry/IRect";

import rectangle from "./rectangle";

/** 只移动手柄对应的边，拖过对边时重新确定左上角。 */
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
