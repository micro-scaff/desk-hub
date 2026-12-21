import {
  ipcMain,
  screen
} from "electron";
import type {
  BrowserWindow,
  Display
} from "electron";

import type IScreenImage from "@/platform/screens/IScreenImage";

import hideOverlay from "./screens/hideOverlay";
import showOverlays from "./screens/showOverlays";
import type captureTiming from "./screens/captureTiming";

interface IFrame {
  window: BrowserWindow;
  image?: IScreenImage;
  loaded: Promise<void>;
  ready: boolean;
  displayId: number;
}

interface IOverlays {
  show: (screens: Promise<IScreenImage[]>, focusId?: number, mark?: ReturnType<typeof captureTiming>) => Promise<Uint8Array | undefined>;
  windows: () => BrowserWindow[];
  frame: (senderId: number) => IFrame | undefined;
  finish: (png?: Uint8Array, error?: Error) => void;
}

/** 每块屏幕独立保存原图，按发送方窗口编号向对应浮层分发。 */
export function createOverlays(createWindow: (display: Display) => BrowserWindow): IOverlays {
  const frames = new Map<number, IFrame>();

  let finish: ((png?: Uint8Array, error?: Error) => void) | undefined;

  function cancel(): void {
    finish?.();
  }

  function windows(): BrowserWindow[] {
    return Array.from(frames.values(), frame => {
      return frame.window;
    });
  }

  function show(screens: Promise<IScreenImage[]>, focusId?: number, mark?: ReturnType<typeof captureTiming>): Promise<Uint8Array | undefined> {
    return new Promise<Uint8Array | undefined>((resolve, reject) => {
      let release: () => void;

      let prepared: Promise<void> | undefined;

      // 允许浮层先请求原图。取消时同样唤醒等待中的 IPC，防止旧窗口读到下一次的图片。
      // eslint-disable-next-line unicorn/prefer-promise-with-resolvers -- 项目的 ES2023 类型库不包含 Promise.withResolvers。
      const loaded = new Promise<void>(ready => {
        release = ready;
      });

      const timeout = setTimeout(() => {
        finish?.(undefined, new Error("截图窗口加载超时，请重试。"));
      }, 15_000);

      function failed(): void {
        complete(undefined, new Error("截图窗口加载失败，请重试。"));
      }

      async function onReady(event: Electron.IpcMainEvent): Promise<void> {
        const frame = frames.get(event.sender.id);

        if (!frame?.image || frame.ready) {
          return;
        }

        frame.ready = true;

        // 只在最后一屏就绪时查询光标位置，所有屏幕一起显示。
        for (const item of frames.values()) {
          if (!item.ready) {
            return;
          }
        }

        try {
          mark?.("painted");
          clearTimeout(timeout);
          const focusedId = focusId ?? screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).id;

          const focused = [
            ...frames.values()
          ].find(item => {
            return item.displayId === focusedId;
          });

          await showOverlays(windows(), focused?.window, prepared);

          if (finish === complete) {
            mark?.("shown");
          }
        } catch {
          failed();
        }
      }

      // 任一浮层完成、取消或异常退出时，同步清理其他屏幕的窗口和监听。
      function complete(png?: Uint8Array, error?: Error): void {
        if (finish !== complete) {
          return;
        }

        finish = undefined;
        release();
        clearTimeout(timeout);
        ipcMain.off("capture:ready", onReady);

        for (const frame of frames.values()) {
          if (frame.window.isDestroyed()) {
            continue;
          }

          frame.window.off("closed", cancel);
          frame.window.webContents.off("render-process-gone", failed);
          frame.window.webContents.off("did-fail-load", failed);

          hideOverlay(frame.window, "close");
        }

        frames.clear();

        if (error) {
          reject(error);
        } else {
          resolve(png);
        }
      }

      finish = complete;
      ipcMain.on("capture:ready", onReady);

      // 窗口创建和采集并行进行，按显示器编号匹配，不能依赖异步返回的先后顺序。
      void screens.then(images => {
        if (finish !== complete) {
          return;
        }

        mark?.("captured");

        for (const frame of frames.values()) {
          frame.image = images.find(item => {
            return item.display.id === frame.displayId;
          });

          if (!frame.image) {
            throw new Error("显示器已变化，请重新截图。");
          }
        }

        prepared = showOverlays.prepare(windows());
        mark?.("dispatch");
        release();
      }).catch(error => {
        complete(undefined, error instanceof Error ? error : new Error("读取屏幕失败，请重试。"));
      });

      try {
        const displays = screen.getAllDisplays();

        if (displays.length === 0) {
          throw new Error("未检测到可用显示器，请检查屏幕连接。");
        }

        for (const display of displays) {
          const window = createWindow(display);

          frames.set(window.webContents.id, {
            window,
            loaded,
            ready: false,
            displayId: display.id
          });
          window.setBounds(display.bounds);
          window.once("closed", cancel);
          window.webContents.once("render-process-gone", failed);
          window.webContents.once("did-fail-load", failed);
        }
      } catch (error) {
        complete(undefined, error instanceof Error ? error : new Error("无法打开截图窗口。"));
      }
    });
  }

  return {
    show,
    windows,
    frame: frames.get.bind(frames),
    finish: (png, error) => {
      return finish?.(png, error);
    }
  };
}
