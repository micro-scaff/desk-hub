/**
 * 普通截图默认保留桌面原貌，开启隐藏主窗时优先按窗口编号过滤。
 */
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

import clearMain from "./clearMain";
import withWindows from "./withWindows";
import needsPermission from "./needsPermission";
import loadMacCapture from "./loadMacCapture";
import macScreens from "./macScreens";
import type captureTiming from "./captureTiming";

interface IOptions {
  main: BrowserWindow;
  hideMainWindow?: boolean;
  detectWindows?: boolean;
  getPetWindow?: () => BrowserWindow | undefined;
  getOverlays?: () => BrowserWindow[];
  onHide?: () => void;
  overlayHidden?: boolean;
  tray: boolean;
  scroll: boolean;
  signal: AbortSignal;
  mark?: ReturnType<typeof captureTiming>;
}

/**
 * 按主窗口所在屏幕的刷新率计算，系统未提供刷新率时按 60 Hz 计算。
 * @param main 用于定位显示器的主窗口。
 * @param twoFrames 是否等待两个刷新周期。
 * @returns 取屏前需要等待的毫秒数。
 */
function refreshDelay(main: BrowserWindow, twoFrames: boolean): number {
  const {
    displayFrequency
  } = screen.getDisplayMatching(main.getBounds());

  const frame = Math.min(34, Math.ceil(1000 / (displayFrequency > 0 ? displayFrequency : 60)));

  // macOS 需要提交透明度和隐藏操作，给合成器留出两帧，高刷屏也至少等待 34 ms。
  return twoFrames ? Math.max(34, frame * 2) : frame;
}

/**
 * 通过 Electron 采集普通或滚动截图，首帧无需等待自动选窗。
 * @param options 本轮截图的取屏及窗口配置。
 * @returns 通过权限检查的各屏画面。
 */
async function readDesktop(options: IOptions): Promise<IScreenImage[]> {
  const {
    signal, scroll, mark, main, hideMainWindow, detectWindows, getPetWindow
  } = options;

  mark?.("electron");
  const screens = await withWindows(detectWindows, hideMainWindow ? [
    main
  ] : [], signal, readScreens(signal, undefined, !scroll), getPetWindow, options);

  signal.throwIfAborted();

  if (needsPermission()) {
    throw new Error("未获得屏幕录制权限。");
  }

  return screens;
}

/**
 * macOS 后台主窗重新显示会前移，临时透明可以保持原层级。
 * @param options 当前截图会话的窗口和采集选项。
 * @param wait 主窗口透明后等待桌面刷新的毫秒数。
 * @returns 主窗口下方的屏幕画面列表。
 */
async function readBehindMain(options: IOptions, wait: number): Promise<IScreenImage[]> {
  const {
    main, signal
  } = options;

  const restore = clearMain(main, signal);

  try {
    await delay(wait, undefined, {
      signal
    });

    // 等整轮截图结束后再恢复，避免主窗在浮层显示前闪现。
    return await readDesktop(options);
  } catch (error) {
    restore?.();

    throw error;
  }
}

/**
 * 只有实际收起的主窗口才由截图会话在结束时恢复。
 * @param options 本次截图的窗口控制参数。
 * @param options.main 需要暂时收起的主窗口。
 * @param options.onHide 记录窗口已隐藏的回调。
 * @param options.signal 截图会话的取消信号。
 * @param wait 取屏前等待桌面刷新的毫秒数。
 * @returns 完成主窗口隐藏和刷新等待的任务。
 */
async function hideMain({
  main, onHide, signal
}: IOptions, wait: number): Promise<void> {

  // 让 macOS 的淡出动画从完全透明开始，避免首帧出现残影。
  const restore = process.platform === "darwin" ? clearMain(main, signal) : undefined;

  try {
    onHide?.();
    main.hide();
    await delay(wait, undefined, {
      signal
    });
  } finally {
    restore?.();
  }

  signal.throwIfAborted();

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
    if (binding && !hide && overlayHidden && !tray) {
      macScreens.prepareDisplays(binding, signal);
    }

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

    const images = await withWindows(options.detectWindows, exclude, signal, macScreens(binding, signal, exclude), options.getPetWindow, options);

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
