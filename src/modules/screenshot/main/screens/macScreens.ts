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

/** 用系统窗口编号排除指定窗口，不能误用 Electron 的进程内编号。 */
function windowNumber(win: BrowserWindow): number {
  const match = (/^window:(\d+):\d+$/u).exec(win.getMediaSourceId());

  return Number(match?.[1]);
}

/** 一次只读本轮所需的显示器。任何一屏失败都放弃整批，避免拼入旧画面。 */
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
