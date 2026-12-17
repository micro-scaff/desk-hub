import type {
  BrowserWindow
} from "electron";

import {
  setTimeout as wait
} from "node:timers/promises";

/** 先让所有屏幕的截图对齐桌面，再将键盘焦点给目标屏幕。 */
export default async function showOverlays(windows: BrowserWindow[], focused?: BrowserWindow): Promise<void> {
  const mac = process.platform === "darwin";

  for (const win of windows) {

    // macOS 的窗口入场动画会缩放整张桌面截图，透明显示可以跳过这段动画。
    if (mac) {
      win.setOpacity(0);
    }

    win.showInactive();
  }

  if (mac) {

    // 给合成器留出约两个 60 Hz 刷新周期来替换空白底色。取消时这些窗口会被销毁。
    await wait(34);

    for (const win of windows) {
      if (!win.isDestroyed()) {
        win.setOpacity(1);
      }
    }
  }

  if (focused && !focused.isDestroyed()) {
    focused.focus();
  }
}
