/**
 * 多屏截图统一恢复交互和焦点，macOS 透明入场与首帧绘制并行。
 */
import type {
  BrowserWindow
} from "electron";

import {
  setTimeout as wait
} from "node:timers/promises";

import type IScreenImage from "@/platform/screens/IScreenImage";

import type captureTiming from "./captureTiming";

/**
 * 取屏完成后，利用传图和绘制的时间让 macOS 完成透明入场。
 * @param windows 准备显示的截图浮层。
 * @param images 首帧各屏的实际刷新率，刷新和未知刷新率沿用原来的等待。
 * @returns 透明窗口入场等待期结束后完成的任务。
 */
function prepareMac(windows: BrowserWindow[], images?: IScreenImage[]): Promise<void> {
  for (const win of windows) {
    win.setIgnoreMouseEvents(true);
    win.setOpacity(0);
    win.showInactive();
  }

  // 高刷屏只等两次刷新，混合刷新率按最慢屏幕计算，最多沿用原来的 34 毫秒。
  const hz = images?.length ? Math.min(...images.map(image => {
    return image.display.displayFrequency || 60;
  })) : 60;

  return wait(hz > 60 ? Math.max(16, Math.ceil(2000 / hz)) : 34);
}

/**
 * 等待截图首帧和窗口入场完成，再统一启用操作并聚焦目标屏。
 * @param windows 本次需要显示的浮层列表。
 * @param focused 优先接收键盘输入的浮层。
 * @param prepared 已提前启动的透明入场任务，刷新时可省略。
 * @param mark 可选的显示与焦点诊断回调。
 * @returns 浮层完成显示和焦点分配的信号。
 */
async function showOverlays(windows: BrowserWindow[], focused?: BrowserWindow, prepared?: Promise<void>, mark?: ReturnType<typeof captureTiming>): Promise<void> {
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
    if (mark?.screen) {
      focused.once("focus", () => {
        mark("focused");
      });
    }

    focused.focus();
  }
}

/**
 * 取屏成功后配置浮层层级，并在 macOS 上提前启动透明入场。
 * @param windows 已完成取屏的各屏浮层。
 * @param images 本轮原图及对应的显示器配置。
 * @returns macOS 窗口合成的等待任务，其他平台返回 undefined。
 */
showOverlays.prepare = (windows: BrowserWindow[], images?: IScreenImage[]): Promise<void> | undefined => {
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

  return mac ? prepareMac(windows, images) : undefined;
};

export default showOverlays;
