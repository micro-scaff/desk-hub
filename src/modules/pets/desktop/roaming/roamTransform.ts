/** 把漫游位置换算成适配工作区的显示变换。 */
import type IPoint from "../../types/geometry/IPoint";

/**
 * 以可移动区域的比例定位，工作区或成长尺寸变化时仍保持在屏内。
 * @param point 归一化的落脚位置。
 * @param point.x 水平方向比例。
 * @param point.y 垂直方向比例。
 * @returns 合成器使用的位移。
 */
export default function roamTransform({
  x, y
}: IPoint): string {
  return `translate(calc(${x * 100}vw - ${x * 100}%), calc(${y * 100}vh - ${y * 100}%))`;
}
