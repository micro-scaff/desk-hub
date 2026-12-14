import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  IpcMainEvent
} from "electron";

/** 不把窗口加载完毕当作图片可见。仅当这张图成功解码，才结束原来的框选。 */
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
