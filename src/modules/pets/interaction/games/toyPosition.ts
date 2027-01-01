/**
 * 对拖放和点击采用相同的落点限制，保证宠物能追上玩具。
 */
import {
  clamp
} from "@/shared/utils/geometry";
import type {
  IPoint
} from "@/shared/utils/geometry";

import type IRound from "./IRound";

/**
 * 根据拖动距离计算玩具在舞台中的位置，投球时多滚动一小段。
 * @param field 舞台大小、朝向与宠物中心。
 * @param offset 相对起点的拖动像素，缺少时自动投向远端。
 * @param rolling 是否在松手后继续滚动。
 * @returns 已避开屏幕边缘的玩具中心。
 */
export default function toyPosition(field: IRound["field"], offset?: IPoint, rolling = false): IPoint {
  const {
    width, direction
  } = field;

  const start = direction === 1 ? 32 : width - 32;

  const extra = rolling ? 1.36 : 1;

  const size = Math.min(width / 2, 24);

  return {
    x: clamp(start + (offset ? offset.x * extra : direction * width), size, width - size),
    y: clamp(64 + (offset ? offset.y * extra : -18), 24, 96)
  };
}
