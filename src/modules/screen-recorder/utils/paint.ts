/**
 * 在标注窗口与录制图层共用相同的画笔和文字排版。
 */
import {
  paint as draw
} from "@/shared/capture/utils/drawing";

import type {
  IMark
} from "../types";
import inkShape from "./inkShape";

/**
 * 重绘标注列表，或在保留现有像素的情况下追加一段笔迹。
 * @param canvas 目标透明画布。
 * @param marks 本次要绘制的归一化标注。
 * @param append 是否保留已有内容，默认先清空画布。
 * @returns {void} 无返回值。
 */
export default function paint(canvas: HTMLCanvasElement, marks: IMark[], append = false): void {
  const context = canvas.getContext("2d");

  if (!context) {
    return;
  }

  if (!append) {
    context.clearRect(0, 0, canvas.width, canvas.height);
  }

  for (const mark of marks) {
    if (mark.points.length > 0) {
      draw(context, inkShape(mark, canvas));
    }
  }
}
