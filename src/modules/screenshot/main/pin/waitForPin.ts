import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  IpcMainEvent
} from "electron";

/**
 * 等待贴图窗口确认内容解码成功，加载失败、关闭或超时时拒绝等待。
 * @param win 负责解码内容并发送就绪通知的窗口。
 * @returns 贴图可见内容就绪的信号。
 */
export default function waitForPin(win: BrowserWindow): Promise<void> {
  const contents = win.webContents;

  return new Promise((resolve, reject) => {
    const timeout = setTimeout(failed, 12_000);

    function cleanup(): void {
      clearTimeout(timeout);
      ipcMain.off("pin:ready", ready);
      win.off("closed", failed);
      contents.off("render-process-gone", failed);
      contents.off("did-fail-load", failed);
    }

    function failed(): void {
      cleanup();
      reject(new Error("贴图加载失败，请重试。"));
    }

    function ready(event: IpcMainEvent, success: boolean): void {
      if (event.sender !== contents) {
        return;
      }

      if (!success) {
        failed();

        return;
      }

      cleanup();
      resolve();
    }

    ipcMain.on("pin:ready", ready);
    win.once("closed", failed);
    contents.once("render-process-gone", failed);
    contents.once("did-fail-load", failed);
  });
}
