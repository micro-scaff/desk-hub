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

/** 仅在无法按窗口过滤时才收起浮层。原生取屏时主窗可能仍可见，回退时也必须避开它。 */
async function fallback(visible: BrowserWindow[], focused: BrowserWindow, main: BrowserWindow, id: number, signal: AbortSignal): Promise<IScreenImage | undefined> {

  // 首次取屏已经清除的主窗由截图会话恢复，F5 结束时不能再把它设回透明。
  const opacity = process.platform === "darwin" && !main.isDestroyed() && main.isVisible() && !main.isMinimized()
    ? main.getOpacity()
    : 0;

  try {
    if (opacity > 0) {
      main.setOpacity(0);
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
      if (opacity > 0 && !main.isDestroyed()) {
        main.setOpacity(opacity);
      }
    }
  }
}

/** 只更新发起刷新的屏幕，其他屏幕上的标注、选区始终保持原样。 */
export default function refreshOverlay(overlays: ReturnType<typeof createOverlays>, getMain: () => BrowserWindow) {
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
      const main = getMain();

      const binding = loadMacCapture();

      let next: IScreenImage | undefined;

      if (binding) {
        const excluded = !main.isDestroyed() && main.isVisible() && !main.isMinimized() ? [
          ...visible,
          main
        ] : visible;

        const images = await macScreens(binding, signal, excluded, frame.displayId);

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
