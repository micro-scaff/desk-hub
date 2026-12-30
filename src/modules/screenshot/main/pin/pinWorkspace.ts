import {
  screen
} from "electron";

import {
  clamp
} from "@/shared/utils/geometry";

import type IPin from "./IPin";
import pinBounds from "./pinBounds";

/**
 * 进入编辑时为工具栏临时扩展窗口，退出时恢复贴图布局。
 * @param pin 切换工作区的贴图。
 * @param active 是否启用编辑工作区。
 * @returns {void} 无返回值。
 */
export default function setWorkspace(pin: IPin, active: boolean): void {
  if (typeof active !== "boolean" || pin.busy || !pin.png || pin.thumb) {
    throw new Error("当前贴图无法切换标注状态。");
  }

  if (active === Boolean(pin.workspace)) {
    return;
  }

  if (!active) {
    pin.win.setBounds(pinBounds(pin));
    pin.workspace = undefined;

    return;
  }

  const before = pin.win.getBounds();

  const {
    workArea
  } = screen.getDisplayMatching(before);

  const width = Math.min(workArea.width, Math.max(620, before.width + 52));

  const height = Math.min(workArea.height, Math.max(400, before.height + 210));

  const x = before.x + Math.floor((before.width - width) / 2);

  const y = before.y + Math.floor((before.height - height) / 2);

  pin.win.setBounds({
    width,
    height,
    x: clamp(x, workArea.x, workArea.x + workArea.width - width),
    y: clamp(y, workArea.y, workArea.y + workArea.height - height)
  });
  pin.workspace = {
    before,
    after: pin.win.getBounds()
  };
}
