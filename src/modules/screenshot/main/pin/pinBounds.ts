import type {
  Rectangle
} from "electron";

import type IPin from "./IPin";

/**
 * 扣除编辑工具栏的临时占位，保留编辑期间用户移动窗口的距离。
 * @param pin 正在查看或编辑的贴图。
 * @returns 贴图内容对应的桌面逻辑边界。
 */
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
