import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  IpcMainEvent
} from "electron";

/**
 * 等待控制条注册进度和结束操作，避免开始采集后无法取消。
 * @param win 负责发送就绪通知的控制条窗口。
 * @param signal 当前滚动采集的取消信号。
 * @returns 控制条就绪的信号，超时或取消时拒绝等待。
 */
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
