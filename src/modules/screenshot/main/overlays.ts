import {
  ipcMain,
  screen
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import type {
  IScreenImage
} from "./screens";

interface IFrame {
  window: BrowserWindow;
  png: Uint8Array;
  ready: boolean;
  displayId: number;
}

interface IOverlays {
  show: (screens: IScreenImage[]) => Promise<Uint8Array | undefined>;
  frame: (senderId: number) => Uint8Array | undefined;
  finish: (png?: Uint8Array, error?: Error) => void;
}

/** 每块屏幕独立保存原图，按发送方窗口编号向对应浮层分发。 */
export function createOverlays(createWindow: (bounds: Rectangle) => BrowserWindow): IOverlays {
  const frames = new Map<number, IFrame>();

  let finish: ((png?: Uint8Array, error?: Error) => void) | undefined;

  function cancel(): void {
    finish?.();
  }

  function show(screens: IScreenImage[]): Promise<Uint8Array | undefined> {
    return new Promise<Uint8Array | undefined>((resolve, reject) => {
      const timeout = setTimeout(() => {
        finish?.(undefined, new Error("截图窗口加载超时，请重试。"));
      }, 15_000);

      function onReady(event: Electron.IpcMainEvent): void {
        const frame = frames.get(event.sender.id);

        if (!frame || frame.ready) {
          return;
        }

        frame.ready = true;

        // 所有画布都完成首帧绘制后再一起显示，避免出现部分屏幕闪黑。
        for (const item of frames.values()) {
          if (!item.ready) {
            return;
          }
        }

        clearTimeout(timeout);
        const focused = screen.getDisplayNearestPoint(screen.getCursorScreenPoint());

        for (const item of frames.values()) {
          item.window.showInactive();
        }

        for (const item of frames.values()) {
          if (item.displayId === focused.id) {
            item.window.focus();
          }
        }
      }

      // 任一浮层完成、取消或异常退出时，同步清理其他屏幕的窗口和监听。
      finish = (png, error) => {
        finish = undefined;
        clearTimeout(timeout);
        ipcMain.off("capture:ready", onReady);

        for (const frame of frames.values()) {
          if (frame.window.isDestroyed()) {
            continue;
          }

          frame.window.off("closed", cancel);
          frame.window.webContents.off("render-process-gone", cancel);
          frame.window.destroy();
        }

        frames.clear();

        if (error) {
          reject(error);
        } else {
          resolve(png);
        }
      };

      ipcMain.on("capture:ready", onReady);

      try {
        for (const {
          display, png
        } of screens) {
          const window = createWindow(display.bounds);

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
      } catch (error) {
        finish(undefined, error instanceof Error ? error : new Error("无法打开截图窗口。"));
      }
    });
  }

  return {
    show,
    frame: senderId => {
      return frames.get(senderId)?.png;
    },
    finish: (png, error) => {
      return finish?.(png, error);
    }
  };
}
