import type {
  Rectangle,
  Size
} from "electron";

import {
  clamp
} from "@/shared/utils/geometry";

import type IPinLayout from "./IPinLayout";
import zoomLayout from "./zoomLayout";

/** 框选贴图沿用选区中心。打开的文件和滚动长图居中，给桌面留出操作空间。 */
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
