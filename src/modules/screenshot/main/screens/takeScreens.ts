/** 窗口隐藏后等待桌面合成器刷新，再按截图模式读取屏幕。 */
import {
  screen
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  setTimeout as delay
} from "node:timers/promises";

import needsPermission from "./needsPermission";
import readScreens from "./readScreens";
import type IScreenImage from "./IScreenImage";

interface IOptions {
  main: BrowserWindow;
  hide: boolean;
  overlayHidden?: boolean;
  tray: boolean;
  scroll: boolean;
  signal: AbortSignal;
}

/** 按主窗口所在屏幕的刷新率留出一帧。系统未提供刷新率时按 60 Hz 计算。 */
function refreshDelay(main: BrowserWindow): number {
  const {
    displayFrequency
  } = screen.getDisplayMatching(main.getBounds());

  return Math.min(34, Math.ceil(1000 / (displayFrequency > 0 ? displayFrequency : 60)));
}

/**
 * 仅当主窗口、桌面浮层或托盘菜单需要收起时等待桌面刷新。
 * @param options 捕获模式和本次临时收起的窗口状态。
 * @param options.main 主窗口实例。
 * @param options.hide 是否需要在采集前隐藏主窗口。
 * @param options.overlayHidden 是否刚刚收起桌面浮层。
 * @param options.tray 是否通过托盘菜单触发。
 * @param options.scroll 是否采集滚动长图。
 * @param options.signal 中止当前采集的信号。
 * @returns 各显示器的截图。
 */
export default async function takeScreens({
  main, hide, overlayHidden, tray, scroll, signal
}: IOptions): Promise<IScreenImage[]> {
  if (hide || overlayHidden || tray) {

    // 托盘菜单有额外的系统收起动画，保留原有等待时间。
    const wait = tray ? 140 : refreshDelay(main);

    if (hide) {
      main.hide();
    }

    await delay(wait, undefined, {
      signal
    });

    if (hide && main.isVisible()) {
      throw new Error("主窗口未能隐藏，请重试。");
    }
  }

  const screens = await readScreens(signal, undefined, !scroll);

  signal.throwIfAborted();

  if (needsPermission()) {
    throw new Error("未获得屏幕录制权限。");
  }

  return screens;
}
