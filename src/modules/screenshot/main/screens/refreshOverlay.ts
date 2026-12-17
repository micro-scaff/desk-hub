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

/** 只更新发起刷新的屏幕，其他屏幕上的标注、选区始终保持原样。 */
export default function refreshOverlay(overlays: ReturnType<typeof createOverlays>) {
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
      ] = await readScreens(signal, frame.displayId, true);

      if (!next || needsPermission() || frame !== overlays.frame(id)) {
        throw new Error("未能重新获取屏幕，请检查录屏权限。");
      }

      frame.image = next;

      return {
        bytes: next.bytes,
        mime: next.mime
      };
    } finally {
      try {
        if (!signal.aborted) {
          await showOverlays(visible.filter(win => {
            return !win.isDestroyed();
          }), frame.window);
        }
      } finally {
        busy = false;
      }
    }
  };
}
