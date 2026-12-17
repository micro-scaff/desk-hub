import type {
  Rectangle
} from "electron";

import type IPin from "./IPin";

/** 编辑工具条占用的临时空间不计入贴图尺寸。保留编辑期间用户移动的距离。 */
export default function pinBounds(pin: IPin): Rectangle {
  const current = pin.win.getBounds();

  if (!pin.workspace) {
    return current;
  }

  const {
    before, after
  } = pin.workspace;

  return {
    ...before,
    x: before.x + current.x - after.x,
    y: before.y + current.y - after.y
  };
}
