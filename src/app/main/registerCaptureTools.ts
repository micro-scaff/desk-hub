import type {
  BrowserWindow
} from "electron";

import {
  registerCapture
} from "@/modules/screenshot/main";
import type ICaptureHost from "@/modules/screenshot/main/ICaptureHost";
import registerScroll from "@/modules/scroll/main";

import {
  createOverlay,
  createPin,
  createScrollBar
} from "./windows";

/**
 * 让普通和滚动截图共用浮层与桌宠控制。
 * @param main 应用主窗口。
 * @param actions 应用提供的跨工具回调。
 * @returns 主进程截图服务。
 */
export default function registerCaptureTools(main: BrowserWindow, actions: Pick<ICaptureHost, "canExtract" | "onExtractText" | "prepareForCapture" | "getPetWindow" | "onCaptured">): ReturnType<typeof registerCapture> {
  const service = registerCapture({
    ...actions,
    createOverlay,
    createPin,
    getMainWindow: () => {
      return main;
    }
  });

  registerScroll(main, createScrollBar, service);

  return service;
}
