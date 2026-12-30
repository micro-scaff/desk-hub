import {
  screen
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";
import {
  clamp
} from "@/shared/utils/geometry";

import type IPin from "./IPin";
import {
  zoomLayout
} from "./geometry";

/**
 * 按逻辑尺寸调整窗口，解除比例锁定时仅拉伸视图。
 * @param pin 待调整的贴图。
 * @param width 期望的窗口逻辑宽度。
 * @param height 期望的窗口逻辑高度。
 * @param lock 是否保持图片或局部区域的原始比例。
 * @param region 用于确定显示比例的原图像素区域。
 * @returns {void} 无返回值。
 */
export default function resizePin(pin: IPin, width: number, height: number, lock = true, region?: IRect): void {
  const {
    win
  } = pin;

  const current = win.getBounds();

  const {
    workArea
  } = screen.getDisplayMatching(current);

  if (
    [
      width,
      height
    ].some(v => {
      return !(Number.isFinite(v) && v > 0);
    })
  ) {
    throw new Error("请输入有效的窗口尺寸。");
  }

  const size = region ?? pin.thumb?.region ?? pin.size;

  const w = Math.min(width, workArea.width);

  const h = Math.min(height, workArea.height);

  const {
    bounds, scale
  } = zoomLayout(size, current, workArea, Math.min(w / size.width, h / size.height));

  if (!lock) {
    const ratio = Math.min(1, Math.sqrt(8_000_000 / (w * h)));

    const newWidth = clamp(Math.round(w * ratio), 48, 6144);

    const newHeight = clamp(Math.round(h * ratio), 48, 6144);

    bounds.x += Math.floor(bounds.width / 2) - Math.floor(newWidth / 2);
    bounds.y += Math.floor(bounds.height / 2) - Math.floor(newHeight / 2);
    bounds.width = newWidth;
    bounds.height = newHeight;
  }

  bounds.x = clamp(bounds.x, workArea.x, workArea.x + workArea.width - bounds.width);
  bounds.y = clamp(bounds.y, workArea.y, workArea.y + workArea.height - bounds.height);
  win.setBounds(bounds);
  pin.stretch = !lock;
  pin.scale = scale;
}
