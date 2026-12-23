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

/** 滚动截图沿用截图浮层，采集结束后再恢复主窗口和宠物。 */
export default function registerCaptureTools(main: BrowserWindow, actions: Pick<ICaptureHost, "canExtract" | "onExtractText" | "hideForCapture" | "onCaptured">): ReturnType<typeof registerCapture> {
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
