import {
  BrowserWindow
} from "electron";
import type {
  Rectangle
} from "electron";

import loadWindow from "./loadWindow";
import webPreferences from "./webPreferences";

/**
 * 创建不出现在任务栏中的滚动截图控制条。
 * @param bounds 控制条在桌面上的位置和尺寸。
 * @returns 初始隐藏的控制条窗口。
 */
export default function createScrollBar(bounds: Rectangle): BrowserWindow {
  const win = new BrowserWindow({
    ...bounds,
    webPreferences,
    frame: false,
    resizable: false,
    movable: false,
    hasShadow: false,
    show: false,
    skipTaskbar: true,
    fullscreenable: false,
    acceptFirstMouse: true
  });

  win.setAlwaysOnTop(true, "screen-saver");

  if (process.platform === "darwin") {
    win.setVisibleOnAllWorkspaces(true, {
      visibleOnFullScreen: true
    });
  }

  win.once("ready-to-show", () => {
    win.showInactive();
  });
  loadWindow(win, "scrollBar");

  return win;
}
