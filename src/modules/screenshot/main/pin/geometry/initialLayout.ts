import type {
  Rectangle,
  Size
} from "electron";

import {
  clamp
} from "@/shared/utils/geometry";

import type IPinLayout from "./IPinLayout";
import zoomLayout from "./zoomLayout";

/**
 * 为新贴图计算工作区内的初始布局，框选贴图优先沿用原选区中心。
 * @param size 贴图内容的原始尺寸。
 * @param workArea 目标显示器的可用逻辑区域。
 * @param anchor 原框选区域在桌面上的逻辑边界，省略时居中。
 * @returns 窗口逻辑边界与实际缩放比例。
 */
export default function initialLayout(size: Size, workArea: Rectangle, anchor?: Rectangle): IPinLayout {
  const fit = Math.min(workArea.width / size.width, workArea.height / size.height);

  // 极细的高分屏选区换算成逻辑坐标后，短边舍入误差较大，以长边推算原比例更稳定。
  const scale = anchor ? Math.min(fit, size.width >= size.height ? anchor.width / size.width : anchor.height / size.height) : Math.min(1, fit * 0.75);

  const layout = zoomLayout(size, anchor ?? workArea, workArea, scale);

  const {
    bounds
  } = layout;

  // 首次显示时避开菜单栏、任务栏和程序坞，不假设主屏或副屏以零为原点。
  bounds.x = clamp(bounds.x, workArea.x, workArea.x + workArea.width - bounds.width);
  bounds.y = clamp(bounds.y, workArea.y, workArea.y + workArea.height - bounds.height);

  return layout;
}
