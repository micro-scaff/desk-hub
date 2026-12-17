/** 普通截图优先按窗口过滤，需要收起窗口时再等待桌面合成器刷新。 */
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
import loadMacCapture from "./loadMacCapture";
import macScreens from "./macScreens";
import readScreens from "./readScreens";
import type IScreenImage from "./IScreenImage";

interface IOptions {
  main: BrowserWindow;
  hide: boolean;
  onHide?: () => void;
  overlayHidden?: boolean;
  tray: boolean;
  scroll: boolean;
  signal: AbortSignal;
}

/** 按主窗口所在屏幕的刷新率计算，系统未提供刷新率时按 60 Hz 计算。 */
function refreshDelay(main: BrowserWindow, macMain: boolean): number {
  const {
    displayFrequency
  } = screen.getDisplayMatching(main.getBounds());

  const frame = Math.min(34, Math.ceil(1000 / (displayFrequency > 0 ? displayFrequency : 60)));

  // macOS 需要提交透明度和隐藏操作，给合成器留出两帧，高刷屏也至少等待 34 ms。
  return macMain ? Math.max(34, frame * 2) : frame;
}

async function readDesktop(signal: AbortSignal, scroll: boolean): Promise<IScreenImage[]> {
  const screens = await readScreens(signal, undefined, !scroll);

  signal.throwIfAborted();

  if (needsPermission()) {
    throw new Error("未获得屏幕录制权限。");
  }

  return screens;
}

/** macOS 的 showInactive 也会把窗口移到前面。后台主窗留在原层级，直到整轮截图结束再恢复。 */
async function readBehindMain(main: BrowserWindow, wait: number, signal: AbortSignal): Promise<IScreenImage[]> {
  const opacity = main.getOpacity();

  function restore(): void {
    if (!main.isDestroyed()) {
      main.setOpacity(opacity);
    }
  }

  try {
    main.setOpacity(0);
    await delay(wait, undefined, {
      signal
    });
    const images = await readDesktop(signal, false);

    // 采集完成后还要等画布就绪。立即恢复会让主窗在浮层出现前闪现。
    signal.throwIfAborted();
    signal.addEventListener("abort", restore, {
      once: true
    });

    return images;
  } catch (error) {
    restore();

    throw error;
  }
}

/**
 * 普通截图优先直接排除主窗。滚动长图需要让出桌面，沿用隐藏主窗和 PNG 采集。
 * @param options 捕获模式和本次临时收起的窗口状态。
 * @param options.main 主窗口实例。
 * @param options.hide 是否需要从画面中排除主窗口。
 * @param options.onHide 仅在实际执行隐藏时登记恢复操作。
 * @param options.overlayHidden 是否刚刚收起桌面浮层。
 * @param options.tray 是否通过托盘菜单触发。
 * @param options.scroll 是否采集滚动长图。
 * @param options.signal 中止当前采集的信号。
 * @returns 各显示器的截图。
 */
export default async function takeScreens({
  main, hide, onHide, overlayHidden, tray, scroll, signal
}: IOptions): Promise<IScreenImage[]> {
  signal.throwIfAborted();
  const binding = scroll ? undefined : loadMacCapture();

  if (binding) {
    if (tray || overlayHidden) {
      await delay(tray ? 140 : refreshDelay(main, true), undefined, {
        signal
      });
    }

    const images = await macScreens(binding, signal, hide ? [
      main
    ] : []);

    signal.throwIfAborted();

    if (images) {
      return images;
    }
  }

  if (hide || (!binding && (overlayHidden || tray))) {
    const macMain = hide && process.platform === "darwin";

    // 托盘菜单有额外的系统收起动画，保留原有等待时间。
    const wait = tray && !binding ? 140 : refreshDelay(main, macMain);

    if (macMain && !scroll && !main.isFocused()) {
      return readBehindMain(main, wait, signal);
    }

    const opacity = macMain ? main.getOpacity() : undefined;

    try {

      // macOS 在 isVisible() 变为 false 后仍会显示淡出动画，先让动画从完全透明开始。
      if (macMain) {
        main.setOpacity(0);
      }

      if (hide) {
        onHide?.();
        main.hide();
      }

      await delay(wait, undefined, {
        signal
      });
    } finally {
      if (opacity !== undefined && !main.isDestroyed()) {
        main.setOpacity(opacity);
      }
    }

    if (hide && main.isVisible()) {
      throw new Error("主窗口未能隐藏，请重试。");
    }
  }

  return readDesktop(signal, scroll);
}
