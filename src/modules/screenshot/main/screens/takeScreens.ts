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

/** 后台快捷键立即取屏。前台先收起主窗并让合成器刷新，避免将主窗口一同截入。 */
export default async function takeScreens({
  main, hide, tray, scroll, signal
}: IOptions): Promise<IScreenImage[]> {
  if (hide || tray) {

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
