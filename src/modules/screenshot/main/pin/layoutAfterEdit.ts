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

/** 旋转后窗口可能因为靠近屏幕边缘而移动。转回原方向时恢复原位和缩放。 */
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
