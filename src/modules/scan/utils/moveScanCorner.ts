import type {
  TCorners
} from "../types";
import validCorners from "./validCorners";

/**
 * 移动单个裁剪角点，将位置限制在原图范围内。
 * @param corners 当前归一化四角。
 * @param index 从左上角顺时针编号的角点索引，从零开始。
 * @param x 目标横坐标与原图宽度的比值。
 * @param y 目标纵坐标与原图高度的比值。
 * @returns 调整后的四角，若选区交叉或退化则返回原四角。
 */
export default function moveScanCorner(corners: TCorners, index: number, x: number, y: number): TCorners {
  const next: TCorners = [
    ...corners
  ];

  next[index] = {
    x: Math.min(1, Math.max(0, x)),
    y: Math.min(1, Math.max(0, y))
  };

  return validCorners(next) ? next : corners;
}
