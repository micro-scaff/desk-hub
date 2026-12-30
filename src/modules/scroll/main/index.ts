import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  Rectangle
} from "electron";

import type IScrollCapture from "@/shared/contracts/capture/IScrollCapture";

import captureScroll from "./captureScroll";

/**
 * 注册滚动截图启动和选区提交通道，限制发起窗口并校验选区尺寸。
 * @param main 允许发起滚动截图的主窗口。
 * @param open 为滚动采集创建控制条的窗口工厂。
 * @param capture 共享截图服务提供的取屏与选区接口。
 * @returns {void} 无返回值。
 */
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
