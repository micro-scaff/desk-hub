import {
  screen
} from "electron";
import type {
  Size
} from "electron";

import type IPin from "./IPin";
import {
  zoomLayout
} from "./geometry";

/**
 * 在内容尺寸变化后重排贴图，反向旋转时尽量恢复原位置和比例。
 * @param pin 需要重新布局的贴图。
 * @param size 编辑后图片的像素尺寸。
 * @param rotate 本次尺寸变化是否来自旋转。
 * @returns {void} 无返回值。
 */
export default function layoutAfterEdit(pin: IPin, size: Size, rotate: boolean): void {
  const {
    win, turn
  } = pin;

  pin.turn = undefined;

  if (size.width === pin.size.width && size.height === pin.size.height) {
    return;
  }

  pin.size = size;
  const current = win.getBounds();

  if (rotate && turn && current.x === turn.after.x && current.y === turn.after.y && current.width === turn.after.width && current.height === turn.after.height) {
    win.setBounds(turn.bounds);
    pin.scale = turn.scale;
    pin.stretch = turn.stretch;

    return;
  }

  const {
    workArea
  } = screen.getDisplayMatching(current);

  const layout = zoomLayout(size, current, workArea, pin.scale);

  win.setBounds(layout.bounds);

  if (rotate) {
    pin.turn = {
      bounds: current,
      after: win.getBounds(),
      scale: pin.scale,
      stretch: pin.stretch
    };
  }

  pin.scale = layout.scale;
  pin.stretch = false;
}
