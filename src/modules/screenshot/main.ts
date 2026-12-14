import {
  app,
  desktopCapturer,
  dialog,
  ipcMain,
  screen,
  shell,
  systemPreferences
} from "electron";
import type {
  BrowserWindow,
  Display,
  Rectangle
} from "electron";

import {
  setTimeout as delay
} from "node:timers/promises";

import {
  validateImage
} from "@/platform/images";

interface ICaptureHost {
  createOverlay(bounds: Rectangle): BrowserWindow;
  getMainWindow(): BrowserWindow;
  onExtractText(png: Uint8Array): void;
  canExtract(): boolean;
}

interface IFrame {
  window: BrowserWindow;
  png: Uint8Array;
  ready: boolean;
  displayId: number;
}

interface IScreenImage {
  display: Display;
  png: Uint8Array;
}

async function readScreens(displays: Display[]): Promise<IScreenImage[]> {

  // Electron also upscales smaller displays to the requested size. Group only
  // displays of equal pixel dimensions so 1:1 crops keep their original detail.
  const groups = new Map<string, Promise<Electron.DesktopCapturerSource[]>>();

  return Promise.all(displays.map(async display => {
    const width = Math.round(display.size.width * display.scaleFactor);

    const height = Math.round(display.size.height * display.scaleFactor);

    const key = `${width}x${height}`;

    let frames = groups.get(key);

    if (!frames) {
      frames = desktopCapturer.getSources({
        types: [
          "screen"
        ],
        thumbnailSize: {
          width,
          height
        }
      });
      groups.set(key, frames);
    }

    const sources = await frames;

    const source = displays.length === 1 && sources.length === 1
      ? sources[0] : sources.find(s => {
        return s.display_id === String(display.id);
      });

    if (!source || source.thumbnail.isEmpty()) {
      throw new Error("无法获取显示器画面，请检查屏幕连接和截图权限。");
    }

    const png = source.thumbnail.toPNG({
      scaleFactor: display.scaleFactor
    });

    return {
      display,
      png
    };
  }));
}

async function requestPermission(): Promise<void> {
  const result = await dialog.showMessageBox({
    type: "info",
    title: "屏幕截图",
    message: "请允许 DeskHub 访问屏幕",
    detail: "前往「隐私与安全性」中的屏幕录制设置，允许当前应用录制屏幕，然后重新打开应用。",
    buttons: [
      "打开系统设置",
      "取消"
    ],
    cancelId: 1
  });

  if (result.response === 0) {
    await shell.openExternal("x-apple.systempreferences:com.apple.preference.security?Privacy_ScreenCapture");
  }
}

export function registerCapture(host: ICaptureHost): () => Promise<void> {
  const frames = new Map<number, IFrame>();

  let active = false;

  let finish: ((png?: Uint8Array, error?: Error) => void) | undefined;

  function cancel(): void {
    finish?.();
  }

  function onMetricsChanged(_event: Electron.Event, _display: Display, changes: string[]): void {

    // Showing a macOS overlay can hide the dock and alter only the work area.
    if (changes.some(key => {
      return [
        "bounds",
        "scaleFactor",
        "rotation"
      ].includes(key);
    })) {
      cancel();
    }
  }

  function showScreens(screens: IScreenImage[]): Promise<Uint8Array | undefined> {
    return new Promise<Uint8Array | undefined>((resolve, reject) => {
      const timeout = setTimeout(() => {
        return finish?.(undefined, new Error("截图窗口加载超时，请重试。"));
      }, 15_000);

      finish = (png, error) => {
        finish = undefined;
        clearTimeout(timeout);
        screen.off("display-added", cancel);
        screen.off("display-removed", cancel);
        screen.off("display-metrics-changed", onMetricsChanged);

        for (const frame of frames.values()) {
          if (!frame.window.isDestroyed()) {
            frame.window.destroy();
          }
        }

        frames.clear();

        if (error) {
          reject(error);
        } else {
          resolve(png);
        }
      };

      screen.on("display-added", cancel);
      screen.on("display-removed", cancel);
      screen.on("display-metrics-changed", onMetricsChanged);

      try {
        for (const {
          display, png
        } of screens) {
          const window = host.createOverlay(display.bounds);

          frames.set(window.webContents.id, {
            window,
            png,
            ready: false,
            displayId: display.id
          });
          window.setAlwaysOnTop(true, "screen-saver");

          if (process.platform === "darwin") {
            window.setVisibleOnAllWorkspaces(true, {
              visibleOnFullScreen: true
            });
          }

          window.setBounds(display.bounds);
          window.once("closed", cancel);
          window.webContents.once("render-process-gone", cancel);
        }

        function ready(): void {
          clearTimeout(timeout);
          const focused = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());

          for (const frame of frames.values()) {
            frame.window.showInactive();
          }

          for (const frame of frames.values()) {
            if (frame.displayId === focused.id) {
              frame.window.focus();
            }
          }
        }

        function onReady(event: Electron.IpcMainEvent): void {
          const frame = frames.get(event.sender.id);

          if (!frame || frame.ready) {
            return;
          }

          frame.ready = true;

          if ([
            ...frames.values()
          ].every(item => {
            return item.ready;
          })) {
            ready();
          }
        }

        ipcMain.on("capture:ready", onReady);
        const cleanup = finish;

        finish = (png, error) => {
          ipcMain.off("capture:ready", onReady);
          cleanup(png, error);
        };
      } catch (error) {
        finish(undefined, error instanceof Error ? error : new Error("无法打开截图窗口。"));
      }
    });
  }

  async function capture(): Promise<Uint8Array | undefined> {
    if (active) {
      return;
    }

    active = true;
    const main = host.getMainWindow();

    const restore = main.isVisible() && !main.isMinimized();

    const wasFocused = main.isFocused();

    try {
      if (restore) {
        main.hide();
      }

      await delay(140); // Wait for the window and native tray menu to disappear.
      const screens = await readScreens(screen.getAllDisplays());

      if (process.platform === "darwin" && systemPreferences.getMediaAccessStatus("screen") !== "granted") {
        throw new Error("未获得屏幕录制权限。");
      }

      return await showScreens(screens);
    } catch (error) {
      if (process.platform === "darwin" && systemPreferences.getMediaAccessStatus("screen") !== "granted") {
        await requestPermission();

        return;
      }

      throw error;
    } finally {
      active = false;

      if (restore && !main.isDestroyed() && !main.isVisible()) {
        if (wasFocused) {
          main.show();
        } else {
          main.showInactive();
        }
      }
    }
  }

  app.on("before-quit", cancel);
  ipcMain.handle("capture:start", event => {
    if (event.sender !== host.getMainWindow().webContents) {
      throw new Error("截图窗口无效");
    }

    return capture();
  });
  ipcMain.handle("capture:frame", event => {
    const frame = frames.get(event.sender.id);

    if (!frame) {
      throw new Error("截图已失效，请重试。");
    }

    return {
      png: frame.png,
      canExtract: host.canExtract()
    };
  });
  ipcMain.on("capture:finish", (event, png?: Uint8Array, extract?: boolean) => {
    if (!frames.has(event.sender.id)) {
      return;
    }

    if (png) {
      validateImage(png);
    }

    finish?.(png);

    if (png && extract && host.canExtract()) {
      host.onExtractText(png);
    }
  });

  return async () => {
    await capture();
  };
}
