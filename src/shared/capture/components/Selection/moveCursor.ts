/**
 * 按用户绑定的方向在原图坐标系内移动取点光标。
 */
import {
  clamp
} from "../../utils/geometry";
import type {
  IPoint
} from "../../utils/geometry";
import type cursorDirections from "./cursorDirections";

/**
 * 在原图像素范围内移动键盘取点光标。
 * @param origin 上次取点或鼠标位置，无坐标时从屏幕中心开始。
 * @param direction 当前快捷键对应的逻辑方向。
 * @param width 原图宽度。
 * @param height 原图高度。
 * @returns 移动后的坐标。
 */
export default function moveCursor(origin: IPoint | undefined, direction: typeof cursorDirections[number], width: number, height: number): IPoint {
  const dx = Number(direction === "right") - Number(direction === "left");

  const dy = Number(direction === "down") - Number(direction === "up");

  return {
    x: clamp((origin?.x ?? Math.floor(width / 2)) + dx, 0, width),
    y: clamp((origin?.y ?? Math.floor(height / 2)) + dy, 0, height)
  };
}
