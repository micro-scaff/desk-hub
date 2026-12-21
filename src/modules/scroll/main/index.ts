import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import type IScrollCapture from "@/shared/contracts/capture/IScrollCapture";

import captureScroll from "./captureScroll";

/** 主窗口发起滚动截图，只有本次会话中已就绪的浮层可以提交选区。 */
export default function registerScroll(main: BrowserWindow, open: (bounds: Rectangle) => BrowserWindow, capture: IScrollCapture): void {
  ipcMain.handle("capture:scroll", event => {
    if (event.sender !== main.webContents) {
      throw new Error("截图窗口无效");
    }

    return capture.startScroll((first, box, signal) => {
      return captureScroll(first, box, open, signal);
    });
  });
  ipcMain.on("capture:region", (event, box: Rectangle) => {
    if (!box || [
      box.x,
      box.y,
      box.width,
      box.height
    ].some(value => {
      return !Number.isSafeInteger(value);
    }) || box.x < 0 || box.y < 0 || box.width < 80 || box.height < 120) {
      return;
    }

    capture.selectRegion(event.sender.id, box);
  });
}
