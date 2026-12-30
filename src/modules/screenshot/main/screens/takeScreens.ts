/** 普通截图默认保留桌面原貌，开启隐藏主窗时优先按窗口编号过滤。 */
import {
  screen
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  setTimeout as delay
} from "node:timers/promises";

import readScreens from "@/platform/screens/readScreens";
import type IScreenImage from "@/platform/screens/IScreenImage";

import withWindows from "./withWindows";
import needsPermission from "./needsPermission";
import loadMacCapture from "./loadMacCapture";
import macScreens from "./macScreens";
import type captureTiming from "./captureTiming";

interface IOptions {
  main: BrowserWindow;
  hideMainWindow?: boolean;
  detectWindows?: boolean;
  onHide?: () => void;
  overlayHidden?: boolean;
  tray: boolean;
  scroll: boolean;
  signal: AbortSignal;
  mark?: ReturnType<typeof captureTiming>;
}

/** 按主窗口所在屏幕的刷新率计算，系统未提供刷新率时按 60 Hz 计算。 */
function refreshDelay(main: BrowserWindow, twoFrames: boolean): number {
  const {
    displayFrequency
  } = screen.getDisplayMatching(main.getBounds());

  const frame = Math.min(34, Math.ceil(1000 / (displayFrequency > 0 ? displayFrequency : 60)));

  // macOS 需要提交透明度和隐藏操作，给合成器留出两帧，高刷屏也至少等待 34 ms。
  return twoFrames ? Math.max(34, frame * 2) : frame;
}

async function readDesktop({
  signal, scroll, mark, main, hideMainWindow, detectWindows
}: IOptions): Promise<IScreenImage[]> {
  mark?.("electron");
  const screens = await withWindows(detectWindows, hideMainWindow ? [
    main
  ] : [], signal, readScreens(signal, undefined, !scroll));

  signal.throwIfAborted();

  if (needsPermission()) {
    throw new Error("未获得屏幕录制权限。");
  }

  return screens;
}

/** macOS 后台主窗重新显示会前移，临时透明可以保持原层级。 */
async function readBehindMain(options: IOptions, wait: number): Promise<IScreenImage[]> {
  const {
    main, signal
  } = options;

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
    const images = await readDesktop(options);

    // 等整轮截图结束后再恢复，避免主窗在浮层显示前闪现。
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

/** 只有实际收起的主窗口才由截图会话在结束时恢复。 */
async function hideMain({
  main, onHide, signal
}: IOptions, wait: number): Promise<void> {
  const mac = process.platform === "darwin";

  const opacity = mac ? main.getOpacity() : undefined;

  try {

    // 让 macOS 的淡出动画从完全透明开始，避免首帧出现残影。
    if (mac) {
      main.setOpacity(0);
    }

    onHide?.();
    main.hide();
    await delay(wait, undefined, {
      signal
    });
  } finally {
    if (opacity !== undefined && !main.isDestroyed()) {
      main.setOpacity(opacity);
    }
  }

  if (main.isVisible()) {
    throw new Error("主窗口未能隐藏，请重试。");
  }
}

/**
 * 等待被隐藏的窗口退出桌面合成，再读取各屏幕的第一帧。
 * @param options 本次采集的窗口、隐藏策略和取消信号。
 * @returns 各屏幕的画面。
 */
export default async function takeScreens(options: IOptions): Promise<IScreenImage[]> {
  const {
    main, hideMainWindow, overlayHidden, tray, scroll, signal, mark
  } = options;

  signal.throwIfAborted();
  const hide = (scroll || hideMainWindow) && main.isVisible() && !main.isMinimized();

  const mac = process.platform === "darwin";

  const binding = scroll ? undefined : loadMacCapture();

  if ((tray || overlayHidden) && (binding || !hide)) {

    // 需要实际隐藏主窗时，托盘和桌宠可以同主窗一起等待。
    await delay(tray ? 140 : refreshDelay(main, mac), undefined, {
      signal
    });
  }

  if (binding) {
    mark?.("native");
    const exclude = hide ? [
      main
    ] : [];

    const images = await withWindows(options.detectWindows, exclude, signal, macScreens(binding, signal, exclude));

    signal.throwIfAborted();

    if (images) {
      return images;
    }

    mark?.("fallback");
  }

  if (hide) {
    const wait = tray && !binding ? 140 : refreshDelay(main, mac);

    if (mac && !scroll && !main.isFocused()) {
      return readBehindMain(options, wait);
    }

    await hideMain(options, wait);
  }

  return readDesktop(options);
}
