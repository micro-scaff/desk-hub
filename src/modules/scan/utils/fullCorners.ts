import type TCorners from "../types/TCorners";

/**
 * 覆盖整张原图的归一化四角，未识别到纸张时用作手动裁剪的起点。
 */
const fullCorners: TCorners = [
  {
    x: 0,
    y: 0
  },
  {
    x: 1,
    y: 0
  },
  {
    x: 1,
    y: 1
  },
  {
    x: 0,
    y: 1
  }
];

export default fullCorners;
