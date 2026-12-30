import {
  clamp
} from "../../utils/geometry";
import type {
  IPoint
} from "../../utils/geometry";

/**
 * 在原图像素范围内移动键盘取点光标。
 * @param origin 上次取点或鼠标位置，无坐标时从屏幕中心开始。
 * @param event 方向键及加速状态。
 * @param width 原图宽度。
 * @param height 原图高度。
 * @returns 移动后的坐标。
 */
export default function moveCursor(origin: IPoint | undefined, event: Pick<KeyboardEvent, "key" | "shiftKey">, width: number, height: number): IPoint {
  const step = event.shiftKey ? 10 : 1;

  const dx = Number(event.key === "ArrowRight") - Number(event.key === "ArrowLeft");

  const dy = Number(event.key === "ArrowDown") - Number(event.key === "ArrowUp");

  return {
    x: clamp((origin?.x ?? Math.floor(width / 2)) + step * dx, 0, width),
    y: clamp((origin?.y ?? Math.floor(height / 2)) + step * dy, 0, height)
  };
}
