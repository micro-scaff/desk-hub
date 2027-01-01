/**
 * 协调所有屏幕的预热领取、首帧显示、焦点和会话清理。
 */
import {
  ipcMain,
  screen
} from "electron";

import type IScreenImage from "@/platform/screens/IScreenImage";

import type IOverlays from "./IOverlays";
import type overlayPool from "./overlayPool";
import showOverlays from "./screens/showOverlays";
import type captureTiming from "./screens/captureTiming";
import createOverlayFrame from "./screens/createOverlayFrame";

/**
 * 取屏时并行创建浮层并按显示器编号匹配原图，全部就绪后一起显示，任一屏退出时统一清理。
 * @param createWindow 为指定显示器提供截图窗口的工厂。
 * @param onShown 本轮显示成功后安排下一轮预热。
 * @returns 显示、查询和关闭本轮浮层的操作。
 */
export function createOverlays(createWindow: ReturnType<typeof overlayPool>["take"], onShown?: () => void): IOverlays {
  const frames = new Map<number, ReturnType<typeof createOverlayFrame>>();

  let finish: ((png?: Uint8Array, error?: Error) => void) | undefined;

  function cancel(): void {
    finish?.();
  }

  function windows(): Electron.BrowserWindow[] {
    return Array.from(frames.values(), frame => {
      return frame.window;
    });
  }

  /**
   * 并行领取浮层与等待画面，用户交付或退出后结束。
   * @param screens 本轮已开始的采集任务。
   * @param focusId 指定的目标屏幕，默认使用鼠标所在屏幕。
   * @param mark 本轮可选的耗时记录函数。
   * @returns 已交付的截图，取消时为空。
   */
  function show(screens: Promise<IScreenImage[]>, focusId?: number, mark?: ReturnType<typeof captureTiming>): Promise<Uint8Array | undefined> {
    return new Promise<Uint8Array | undefined>((resolve, reject) => {
      let release: () => void;

      let prepared: Promise<void> | undefined;

      let shown = false;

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

      /**
       * 每屏只登记一次，最后一屏绘制完成后统一显示。
       * @param event 浮层的绘制完成通知。
       * @returns 本次通知处理结束的信号。
       */
      async function onReady(event: Electron.IpcMainEvent): Promise<void> {
        const frame = frames.get(event.sender.id);

        if (!frame?.image || frame.ready) {
          return;
        }

        frame.ready = true;
        frame.timing?.("ready");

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

          await showOverlays(windows(), focused?.window, prepared, mark);

          if (finish === complete) {
            shown = true;
            mark?.("shown");
            onShown?.();
          }
        } catch {
          failed();
        }
      }

      /**
       * 唤醒等待原图的请求，释放本轮窗口并结算结果。
       * @param png 用户提交的图像，退出时为空。
       * @param error 采集或显示失败时的异常。
       * @returns {void} 无返回值。
       */
      function complete(png?: Uint8Array, error?: Error): void {
        if (finish !== complete) {
          return;
        }

        if (!shown && !error) {
          mark?.("cancelled");
        }

        finish = undefined;
        release();
        clearTimeout(timeout);
        ipcMain.off("capture:ready", onReady);

        for (const frame of frames.values()) {
          frame.close();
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

        prepared = showOverlays.prepare(windows(), images);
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
          const index = frames.size + 1;

          const window = createWindow(display, mark, index);

          frames.set(window.webContents.id, createOverlayFrame(window, display, loaded, index, cancel, failed, mark));
          window.setBounds(display.bounds);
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
