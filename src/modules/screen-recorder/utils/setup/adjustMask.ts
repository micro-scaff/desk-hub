/**
 * 根据输入的百分比调整遮挡区域的位置与尺寸。
 */
import {
  clamp
} from "@/shared/utils/geometry";

import type {
  IBox,
  IMask
} from "../../types";

/**
 * 移动时固定宽高，修改尺寸时固定左上角，并保留已有遮挡样式。
 * @param mask 选中的遮挡区域。
 * @param field 待调整的坐标或尺寸。
 * @param amount 相对于取景画面的目标比例。
 * @returns 始终位于画面内的遮挡，无效数字保留原值。
 */
export default function adjustMask(mask: IMask, field: keyof IBox, amount: number): IMask {
  const position = field === "x" || field === "y";

  if (!Number.isFinite(amount) || (!position && amount <= 0)) {
    return mask;
  }

  const opposite = {
    x: "width",
    y: "height",
    width: "x",
    height: "y"
  } as const;

  const maximum = Math.max(0, 1 - mask[opposite[field]]);

  const minimum = position ? 0 : Math.min(maximum, 0.001);

  return {
    ...mask,
    [field]: clamp(amount, minimum, maximum)
  };
}
