import {
  BrowserWindow
} from "electron";

import loadWindow from "./loadWindow";
import webPreferences from "./webPreferences";

/**
 * 按目标显示器的完整边界创建隐藏浮层，画布就绪后再统一显示。
 * @param bounds 目标显示器在桌面上的逻辑边界。
 * @returns 等待画布就绪的截图浮层。
 */
export default function createOverlay(bounds: Electron.Rectangle): BrowserWindow {
  const overlay = new BrowserWindow({
    ...bounds,
    webPreferences,
    show: false,
    type: process.platform === "darwin" ? "panel" : undefined,
    frame: false,
    skipTaskbar: true,
    resizable: false,
    fullscreenable: false,
    movable: false,
    hasShadow: false,
    roundedCorners: false,
    backgroundColor: "#101012",
    enableLargerThanScreen: true,
    acceptFirstMouse: true
  });

  loadWindow(overlay, "overlay");

  return overlay;
}
