import {
  app
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import {
  setTimeout as delay
} from "node:timers/promises";

import registerActions from "./registerActions";
import {
  captureScroll
} from "./scroll";
import {
  createOverlays
} from "./overlays";
import {
  needsPermission,
  readScreens,
  requestPermission,
  watchDisplays
} from "./screens";

interface ICaptureHost {
  createScrollBar(bounds: Rectangle): BrowserWindow;
  createOverlay(bounds: Rectangle): BrowserWindow;
  getMainWindow(): BrowserWindow;
  onExtractText(png: Uint8Array): void;
  canExtract(): boolean;
}

/** 主窗口、托盘和快捷键共享同一条截图流程，同时只允许一次采集。 */
export function registerCapture(host: ICaptureHost): () => Promise<void> {
  const overlays = createOverlays(bounds => {
    return host.createOverlay(bounds);
  });

  let active: AbortController | undefined;

  let quitting = false;

  let scrolling = false;

  let target:
    | {
        box: Rectangle;
        displayId: number;
      }
    | undefined;

  function region(): typeof target {
    return target;
  }

  function cancel(): void {
    active?.abort();
    overlays.finish();
  }

  async function capture(scroll = false): Promise<Uint8Array | undefined> {
    if (active || quitting) {
      return;
    }

    scrolling = scroll;
    target = undefined;
    const main = host.getMainWindow();

    const restore = main.isVisible() && !main.isMinimized();

    const wasFocused = main.isFocused();

    const stopWatching = watchDisplays(cancel);

    active = new AbortController();
    const {
      signal
    } = active;

    try {
      if (restore) {
        main.hide();
      }

      // 等主窗口和系统托盘菜单收起，避免把它们一并截进画面。
      await delay(140, undefined, {
        signal
      });
      const screens = await readScreens(signal);

      signal.throwIfAborted();

      if (needsPermission()) {
        throw new Error("未获得屏幕录制权限。");
      }

      const result = await overlays.show(screens);

      const selected = region();

      if (!scroll || !selected) {
        return result;
      }

      const first = screens.find(item => {
        return item.display.id === selected.displayId;
      });

      if (first) {
        return await captureScroll(first, selected.box, host.createScrollBar, signal);
      }
    } catch (error) {
      if (signal.aborted) {
        return;
      }

      if (needsPermission()) {
        await requestPermission();

        return;
      }

      throw error;
    } finally {
      stopWatching();
      active = undefined;

      // 还原截图前的可见性和焦点，后台发起的截图不抢占其他应用。
      if (!quitting && restore && !main.isDestroyed() && !main.isVisible()) {
        if (wasFocused) {
          main.show();
        } else {
          main.showInactive();
        }
      }
    }
  }

  app.on("before-quit", () => {
    quitting = true;
    cancel();
  });
  registerActions({
    host,
    overlays,
    capture,
    isScroll: () => {
      return scrolling;
    },
    select: (box, displayId) => {
      target = {
        box,
        displayId
      };
    }
  });

  return async () => {
    await capture();
  };
}
