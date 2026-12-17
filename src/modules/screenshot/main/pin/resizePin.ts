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

/** 宽高是窗口逻辑单位。解锁比例仅拉伸视图，不对原始像素重采样。 */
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
