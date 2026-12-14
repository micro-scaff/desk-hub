import {
  app,
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import {
  setTimeout as delay
} from "node:timers/promises";

import {
  validateImage
} from "@/platform/images";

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

  function cancel(): void {
    active?.abort();
    overlays.finish();
  }

  async function capture(): Promise<Uint8Array | undefined> {
    if (active || quitting) {
      return;
    }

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

      return await overlays.show(screens);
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
  ipcMain.handle("capture:start", event => {
    if (event.sender !== host.getMainWindow().webContents) {
      throw new Error("截图窗口无效");
    }

    return capture();
  });
  ipcMain.handle("capture:frame", event => {
    const png = overlays.frame(event.sender.id);

    if (!png) {
      throw new Error("截图已失效，请重试。");
    }

    return {
      png,
      canExtract: host.canExtract()
    };
  });
  ipcMain.on("capture:finish", (event, png?: Uint8Array, extract?: boolean) => {
    if (!overlays.frame(event.sender.id)) {
      return;
    }

    if (png !== undefined) {
      try {
        validateImage(png);
      } catch (error) {
        overlays.finish(undefined, error instanceof Error ? error : new Error("截图数据无效。"));

        return;
      }
    }

    overlays.finish(png);

    if (png && extract && host.canExtract()) {
      host.onExtractText(png);
    }
  });

  return async () => {
    await capture();
  };
}
