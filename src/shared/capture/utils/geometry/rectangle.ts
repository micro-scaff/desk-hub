import type IPoint from "@/shared/utils/geometry/IPoint";
import type IRect from "@/shared/utils/geometry/IRect";

/**
 * 用两个对角点生成矩形，兼容任意拖动方向。
 * @param a 第一个对角点。
 * @param b 与其相对的另一个顶点。
 * @returns 以左上角为起点、宽高非负的矩形。
 */
export default function rectangle(a: IPoint, b: IPoint): IRect {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    width: Math.abs(a.x - b.x),
    height: Math.abs(a.y - b.y)
  };
}
