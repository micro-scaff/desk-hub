import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  IpcMainEvent
} from "electron";

/** 控制窗口已能响应完成或取消时才能开始连续取帧。 */
export default function waitForControls(win: BrowserWindow, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(failed, 10_000);

    function cleanup(): void {
      ipcMain.off("scroll:ready", ready);
      signal.removeEventListener("abort", failed);
      clearTimeout(timeout);
    }

    function failed(): void {
      cleanup();
      reject(new Error("滚动截图控制条启动失败，请重试。"));
    }

    function ready(event: IpcMainEvent): void {
      if (win.isDestroyed() || event.sender !== win.webContents) {
        return;
      }

      cleanup();
      resolve();
    }

    ipcMain.on("scroll:ready", ready);
    signal.addEventListener("abort", failed, {
      once: true
    });

    if (signal.aborted) {
      failed();
    }
  });
}
