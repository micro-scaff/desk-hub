/**
 * 对接 macOS 单次取屏，按会话关联预枚举任务并验证原始位图。
 */
import {
  screen
} from "electron";
import type {
  BrowserWindow
} from "electron";

import overlayBitmap from "@/platform/screens/overlayBitmap";
import type IScreenImage from "@/platform/screens/IScreenImage";

import type loadMacCapture from "./loadMacCapture";
import needsPermission from "./needsPermission";

type TMacCapture = NonNullable<ReturnType<typeof loadMacCapture>>;

const preparations = new WeakMap<AbortSignal, object>();

/**
 * 用系统窗口编号排除指定窗口，不能误用 Electron 的进程内编号。
 * @param win 需要从取屏结果中排除的窗口。
 * @returns 系统媒体源中的窗口编号，解析失败时为 NaN。
 */
function windowNumber(win: BrowserWindow): number {
  const match = (/^window:(\d+):\d+$/u).exec(win.getMediaSourceId());

  return Number(match?.[1]);
}

/**
 * 按本轮需求调用原生取屏，任一屏失败时放弃整批画面。
 * @param binding 已加载的 macOS 取屏接口。
 * @param signal 本轮截图的取消信号。
 * @param exclude 取屏时需要过滤的可见窗口。
 * @param displayId 目标显示器编号，省略时读取全部显示器。
 * @returns 按目标显示器顺序排列的原图，无法完成原生取屏时返回 undefined。
 */
async function macScreens(binding: TMacCapture, signal: AbortSignal, exclude: BrowserWindow[], displayId?: number): Promise<IScreenImage[] | undefined> {
  signal.throwIfAborted();
  const prepared = preparations.get(signal);

  preparations.delete(signal);

  if (process.platform !== "darwin" || needsPermission()) {
    binding.invalidateDisplays?.();

    return;
  }

  try {
    const ids = exclude.map(win => {
      return windowNumber(win);
    });

    if (ids.some(id => {
      return !Number.isSafeInteger(id) || id <= 0 || id > 0xFF_FF_FF_FF;
    })) {
      return;
    }

    const displays = screen.getAllDisplays().filter(display => {
      return displayId === undefined || display.id === displayId;
    });

    if (displays.length === 0) {
      binding.invalidateDisplays?.();

      return;
    }

    const targets = displays.map(({
      id, size, scaleFactor
    }) => {
      return {
        id,
        width: Math.round(size.width * scaleFactor),
        height: Math.round(size.height * scaleFactor)
      };
    });

    const request = prepared && ids.length === 0 && displayId === undefined
      ? binding.capture(ids, targets, prepared)
      : binding.capture(ids, targets);

    const frames = await request;

    signal.throwIfAborted();

    if (!frames || frames.length !== targets.length || needsPermission()) {
      binding.invalidateDisplays?.();

      return;
    }

    return displays.map((display, index): IScreenImage => {
      const pixels = frames[index];

      const bytes = Buffer.isBuffer(pixels) ? overlayBitmap(pixels, display) : undefined;

      if (!bytes) {
        throw new Error("屏幕像素尺寸不匹配。");
      }

      return {
        display,
        bytes,
        mime: "image/bmp"
      };
    });
  } catch {

    // 取消后迟到的结果不能使下一轮取屏失效，也不能再次取屏。
    signal.throwIfAborted();
    binding.invalidateDisplays?.();
  }
}

/**
 * 在桌宠隐藏期间仅启动显示器枚举。句柄只供本轮首帧使用，取消后不会被下一轮认领。
 * @param binding 已加载的原生模块。
 * @param signal 本轮截图的取消信号。
 * @returns {void} 无返回值。
 */
macScreens.prepareDisplays = (binding: TMacCapture, signal: AbortSignal): void => {
  if (process.platform !== "darwin" || signal.aborted || !binding.prepareDisplays || preparations.has(signal)) {
    return;
  }

  try {
    if (needsPermission()) {
      binding.invalidateDisplays?.();

      return;
    }

    const prepared = binding.prepareDisplays();

    if (prepared) {
      preparations.set(signal, prepared);
    }
  } catch {

    // 可选的预枚举失败不影响隐藏结束后的正常取屏。
  }
};

export default macScreens;
