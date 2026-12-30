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
export default async function macScreens(binding: TMacCapture, signal: AbortSignal, exclude: BrowserWindow[], displayId?: number): Promise<IScreenImage[] | undefined> {
  signal.throwIfAborted();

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

    const frames = await binding.capture(ids, targets);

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
