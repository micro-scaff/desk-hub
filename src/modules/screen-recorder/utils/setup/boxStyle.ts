/**
 * 预览图中各个覆盖区域通用的相对定位。
 */
import type {
  CSSProperties
} from "react";

import type {
  IBox
} from "../../types";

/**
 * 将归一化矩形转换为预览图中的百分比位置。
 * @param box 相对于当前选区的矩形。
 * @returns 与取景器等比缩放的定位样式。
 */
export default function boxStyle(box: IBox): CSSProperties {
  return {
    left: `${box.x * 100}%`,
    top: `${box.y * 100}%`,
    width: `${box.width * 100}%`,
    height: `${box.height * 100}%`
  };
}
