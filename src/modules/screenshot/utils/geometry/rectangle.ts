import type IPoint from "@/shared/utils/geometry/IPoint";
import type IRect from "@/shared/utils/geometry/IRect";

/** 根据两个对角点生成选区，支持向任意方向拖动。 */
export default function rectangle(a: IPoint, b: IPoint): IRect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y)
  };
}
