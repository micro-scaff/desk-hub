import {
  ipcMain,
  screen
} from "electron";
import type {
  BrowserWindow,
  Display
} from "electron";

import type {
  IScreenImage
} from "./screens";

interface IFrame {
  window: BrowserWindow;
  image?: IScreenImage;
  loaded: Promise<void>;
  ready: boolean;
  displayId: number;
}

interface IOverlays {
  show: (screens: Promise<IScreenImage[]>, focusId?: number) => Promise<Uint8Array | undefined>;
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

  function show(screens: Promise<IScreenImage[]>, focusId?: number): Promise<Uint8Array | undefined> {
    return new Promise<Uint8Array | undefined>((resolve, reject) => {
      let release: () => void;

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

      function onReady(event: Electron.IpcMainEvent): void {
        const frame = frames.get(event.sender.id);

        if (!frame?.image || frame.ready) {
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

        try {
          const focusedId = focusId ?? screen.getDisplayNearestPoint(screen.getCursorScreenPoint()).id;

          for (const item of frames.values()) {
            item.window.showInactive();
          }

          for (const item of frames.values()) {
            if (item.displayId === focusedId) {
              item.window.focus();
            }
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
          frame.window.destroy();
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

        for (const frame of frames.values()) {
          frame.image = images.find(item => {
            return item.display.id === frame.displayId;
          });

          if (!frame.image) {
            throw new Error("显示器已变化，请重新截图。");
          }

          // macOS 调整跨桌面可见性时可能改变程序坞和前台窗口，等原图读取完毕再设置。
          frame.window.setAlwaysOnTop(true, "screen-saver");

          if (process.platform === "darwin") {
            frame.window.setVisibleOnAllWorkspaces(true, {
              visibleOnFullScreen: true
            });
          }
        }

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
    windows: () => {
      return [
        ...frames.values()
      ].map(frame => {
        return frame.window;
      });
    },
    frame: senderId => {
      return frames.get(senderId);
    },
    finish: (png, error) => {
      return finish?.(png, error);
    }
  };
}
