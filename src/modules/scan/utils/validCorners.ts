import type TCorners from "../types/TCorners";

/**
 * 检查裁剪区域是否位于图像内且构成顺时针凸四边形。
 * @param corners 从左上角开始顺时针排列的归一化四角。
 * @returns 所有角点均未越界且相邻边未交叉或退化时为真。
 */
export default function validCorners(corners: TCorners): boolean {
  return corners.length === 4 && corners.every(({
    x, y
  }, index) => {
    const b = corners[(index + 1) % 4];

    const c = corners[(index + 2) % 4];

    const area = (b.x - x) * (c.y - y) - (b.y - y) * (c.x - x);

    return x >= 0 && x <= 1 && y >= 0 && y <= 1 && area > 0.0001;
  });
}
