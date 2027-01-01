/**
 * 将玩具区和标题区限制在当前显示器内，开局后不跟随宠物临时动作移动。
 */
import {
  clamp
} from "@/shared/utils/geometry";
import type {
  IPoint
} from "@/shared/utils/geometry";

interface IPosition {
  left: number;
  top: number;
}

interface IField extends IPosition {
  origin: IPoint;
  snout: IPoint;
  width: number;
  direction: number;
  panel: IPosition;
  menu: IPosition;
}

/**
 * 把游戏放在宠物旁较宽的一侧，预留一行浮动操作栏。
 * @param rect 宠物在工作区中的边界。
 * @param width 工作区宽度，单位为像素。
 * @param height 工作区高度，单位为像素。
 * @returns 玩具区、操作栏的定位，以及宠物相对玩具区的中心。
 */
export default function gameField(rect: DOMRect, width: number, height: number): IField {
  const x = rect.left + rect.width / 2;

  const y = rect.top + rect.height / 2;

  const direction = x < width / 2 ? 1 : -1;

  const boardWidth = Math.min(232, Math.max(1, width - 16));

  const middle = x + direction * (rect.width / 2 + boardWidth / 2 + 6);

  const left = clamp(middle - boardWidth / 2, 8, width - boardWidth - 8);

  const top = clamp(y - 60, 8, height - 128);

  return {
    left,
    top,
    width: boardWidth,
    direction,
    origin: {
      x: x - left,
      y: y - top
    },
    snout: {
      x: x - left + direction * rect.width * .06,
      y: y - top + rect.height * .08
    },
    panel: {
      left: clamp(left + boardWidth / 2 - 146, 8, width - 300),
      top: top >= 110 ? top - 102 : Math.min(height - 102, top + 128)
    },
    menu: {
      left: clamp(x - 146, 8, width - 300),
      top: clamp(rect.top >= 258 ? rect.top - 250 : rect.bottom + 8, 8, height - 250)
    }
  };
}
