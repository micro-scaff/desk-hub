/** 为同屏宠物安排互不重叠的初始站位。 */
import kinds from "../../species/kinds";
import type IPoint from "../../types/geometry/IPoint";
import petRules from "../../config/petRules";
import type {
  TPetKind
} from "../../types";

/**
 * 沿工作区底边从两侧向内排列，空间不足时向上换行。按成年尺寸留位，避免成长后挤在一起。
 * @param kind 物种标识，决定固定的出发位置。
 * @param width 工作区宽度。
 * @param height 工作区高度。
 * @returns 宠物可移动区域内的相对位置。
 */
export default function initialPosition(kind: TPetKind, width: number, height: number): IPoint {
  const index = kinds.indexOf(kind);

  const size = petRules.stages[2].desktopSizePx;

  const columns = Math.max(2, Math.min(kinds.length, Math.floor(width / size)));

  const row = Math.floor(index / columns);

  const column = index % columns;

  const offset = Math.floor(column / 2) / (columns - 1);

  const room = Math.max(height - size, size * (Math.ceil(kinds.length / columns) - 1), 1);

  return {
    x: column % 2 ? 1 - offset : offset,
    y: 1 - row * size / room
  };
}
