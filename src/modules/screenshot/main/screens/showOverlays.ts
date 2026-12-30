import type {
  BrowserWindow
} from "electron";

import {
  setTimeout as wait
} from "node:timers/promises";

/**
 * 取屏完成后，利用传图和绘制的时间让 macOS 完成透明入场。
 * @param windows 准备显示的截图浮层。
 * @returns 透明窗口入场等待期结束后完成的任务。
 */
function prepareMac(windows: BrowserWindow[]): Promise<void> {
  for (const win of windows) {
    win.setIgnoreMouseEvents(true);
    win.setOpacity(0);
    win.showInactive();
  }

  return wait(34);
}

/**
 * 等待截图首帧和窗口入场完成，再统一启用操作并聚焦目标屏。
 * @param windows 本次需要显示的浮层列表。
 * @param focused 优先接收键盘输入的浮层。
 * @param prepared 已提前启动的透明入场任务，刷新时可省略。
 * @returns 浮层完成显示和焦点分配的信号。
 */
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

/**
 * 取屏成功后配置浮层层级，并在 macOS 上提前启动透明入场。
 * @param windows 已完成取屏的各屏浮层。
 * @returns macOS 窗口合成的等待任务，其他平台返回 undefined。
 */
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
