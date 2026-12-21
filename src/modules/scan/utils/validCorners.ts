import type TCorners from "../types/TCorners";

/** 保证四边形凸且顺时针，拒绝拖点穿过对边或退化为一条线。 */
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
