import type {
  IPoint
} from "../types";

/**
 * 将屏幕上的位移转换到原图坐标系。
 * @param x 水平位移
 * @param y 垂直位移
 * @param turns 顺时针旋转的直角数
 * @returns 原图中的位移
 */
export default function toSourceOffset(x: number, y: number, turns: number): IPoint {
  switch (turns) {
    case 1: {
      return {
        x: y,
        y: -x
      };
    }
    case 2: {
      return {
        x: -x,
        y: -y
      };
    }
    case 3: {
      return {
        x: -y,
        y: x
      };
    }
    default: {
      return {
        x,
        y
      };
    }
  }
}
