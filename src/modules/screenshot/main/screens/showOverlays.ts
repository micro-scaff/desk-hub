import type {
  BrowserWindow
} from "electron";

import {
  setTimeout as wait
} from "node:timers/promises";

/** 取屏完成后，利用传图和绘制的时间让 macOS 完成透明入场。 */
function prepareMac(windows: BrowserWindow[]): Promise<void> {
  for (const win of windows) {
    win.setIgnoreMouseEvents(true);
    win.setOpacity(0);
    win.showInactive();
  }

  return wait(34);
}

/** 首帧与入场都完成才接受输入。刷新时没有提前准备，仍需完整等待。 */
async function showOverlays(windows: BrowserWindow[], focused?: BrowserWindow, prepared?: Promise<void>): Promise<void> {
  if (process.platform === "darwin") {
    await (prepared ?? prepareMac(windows));

    for (const win of windows) {
      if (win.isDestroyed()) {
        continue;
      }

      win.setOpacity(1);
      win.setIgnoreMouseEvents(false);
    }
  } else {
    for (const win of windows) {
      win.showInactive();
    }
  }

  if (focused && !focused.isDestroyed()) {
    focused.focus();
  }
}

/** 各屏取屏全部成功后再设置窗口层级，避免将截图浮层本身截入画面。 */
showOverlays.prepare = (windows: BrowserWindow[]): Promise<void> | undefined => {
  const mac = process.platform === "darwin";

  for (const win of windows) {
    win.setAlwaysOnTop(true, "screen-saver");

    if (mac) {
      win.setVisibleOnAllWorkspaces(true, {
        visibleOnFullScreen: true,
        skipTransformProcessType: true
      });
    }
  }

  return mac ? prepareMac(windows) : undefined;
};

export default showOverlays;
