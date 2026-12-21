import type {
  BrowserWindow
} from "electron";

import {
  setTimeout as wait
} from "node:timers/promises";

import type {
  createOverlays
} from "../overlays";
import readScreens from "./readScreens";
import needsPermission from "./needsPermission";
import hideOverlay from "./hideOverlay";
import showOverlays from "./showOverlays";
import loadMacCapture from "./loadMacCapture";
import macScreens from "./macScreens";
import type IScreenImage from "./IScreenImage";

/** 原生取屏可能只过滤了主窗。回退时临时透明，避免改变原有层级。 */
async function fallback(visible: BrowserWindow[], focused: BrowserWindow, main: BrowserWindow | undefined, id: number, signal: AbortSignal): Promise<IScreenImage | undefined> {
  const opacity = main?.getOpacity() ?? 0;

  try {
    if (opacity > 0) {
      main?.setOpacity(0);
    }

    for (const win of visible) {
      hideOverlay(win, "refresh");
    }

    await wait(50, undefined, {
      signal
    });

    if (visible.some(win => {
      return !win.isDestroyed() && win.isVisible();
    })) {
      throw new Error("未能收起所有截图浮层。");
    }

    const [
      next
    ] = await readScreens(signal, id, true);

    return next;
  } finally {
    try {
      if (!signal.aborted) {
        await showOverlays(visible.filter(win => {
          return !win.isDestroyed();
        }), focused);
      }
    } finally {

      // 首帧已透明的主窗由截图会话负责恢复。
      if (opacity > 0 && main && !main.isDestroyed()) {
        main.setOpacity(opacity);
      }
    }
  }
}

/** 只更新发起刷新的屏幕，其他屏幕上的标注、选区始终保持原样。 */
export default function refreshOverlay(overlays: ReturnType<typeof createOverlays>, getExcludedMain?: () => BrowserWindow | undefined) {
  let busy = false;

  return async (id: number, signal?: AbortSignal) => {
    const frame = overlays.frame(id);

    if (!signal || !frame?.ready || !frame.image || busy) {
      throw new Error("截图窗口不可用，请稍后重试。");
    }

    const visible = overlays.windows().filter(win => {
      return win.isVisible();
    });

    busy = true;

    try {
      const candidate = getExcludedMain?.();

      const main = candidate && !candidate.isDestroyed() && candidate.isVisible() && !candidate.isMinimized() ? candidate : undefined;

      const binding = loadMacCapture();

      let next: IScreenImage | undefined;

      if (binding) {
        const images = await macScreens(binding, signal, main ? [
          ...visible,
          main
        ] : visible, frame.displayId);

        next = images?.[0];
      }

      signal.throwIfAborted();
      next ??= await fallback(visible, frame.window, main, frame.displayId, signal);
      signal.throwIfAborted();

      if (!next || needsPermission() || frame !== overlays.frame(id)) {
        throw new Error("未能重新获取屏幕，请检查录屏权限。");
      }

      frame.image = next;

      return {
        bytes: next.bytes,
        mime: next.mime
      };
    } finally {
      busy = false;
    }
  };
}
