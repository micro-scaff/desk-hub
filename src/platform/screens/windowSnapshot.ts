import {
  screen
} from "electron";
import type {
  BrowserWindow
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";

import type IScreenImage from "./IScreenImage";
import combineSignals from "./combineSignals";
import imageSize from "./imageSize";
import readWindowBounds from "./readWindowBounds";
import windowRects from "./windowRects";

type TProject = (image: IScreenImage) => IRect[];

function empty(): IRect[] {
  return [];
}

function windowId(win: BrowserWindow): number {
  if (process.platform === "win32") {
    return win.getNativeWindowHandle().readUInt32LE(0);
  }

  return Number((/^window:(\d+):\d+$/u).exec(win.getMediaSourceId())?.[1]);
}

/**
 * 与取屏并行获取窗口快照。识别超时、取消或原生接口缺失时保留手动框选。
 * @param exclude 与本次取屏同步排除的主窗口或浮层。
 * @param signal 本轮截图的取消信号。
 * @returns 用同一份窗口快照按屏幕计算选区的函数。
 */
export default async function windowSnapshot(exclude: BrowserWindow[], signal: AbortSignal): Promise<TProject> {
  if (signal.aborted || (process.platform !== "win32" && process.platform !== "darwin")) {
    return empty;
  }

  const deadline = new AbortController();

  const stop = combineSignals([
    signal,
    deadline.signal
  ]);

  const timeout = setTimeout(() => {
    deadline.abort();
  }, 80);

  try {
    const excluded = new Set(exclude.map(win => {
      return windowId(win);
    }));

    if (excluded.has(NaN) || excluded.has(0)) {
      return empty;
    }

    const ended = new Promise<undefined>(resolve => {
      stop.addEventListener("abort", () => {
        resolve(undefined);
      }, {
        once: true
      });
    });

    const data = await Promise.race([
      readWindowBounds(stop),
      ended
    ]);

    if (!data || stop.aborted) {
      return empty;
    }

    return image => {
      if (signal.aborted) {
        return [];
      }

      try {
        const {
          bounds
        } = image.display;

        // Windows 原生坐标为物理像素，按整块屏幕换算，跨屏窗口不能套用单一缩放比例。
        const area = process.platform === "win32" ? screen.dipToScreenRect(null, bounds) : bounds;

        return windowRects(data, excluded, area, imageSize(image));
      } catch {
        return [];
      }
    };
  } catch {
    return empty;
  } finally {
    clearTimeout(timeout);
    deadline.abort();
  }
}
