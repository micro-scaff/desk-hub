import {
  BrowserWindow
} from "electron";
import type {
  Rectangle
} from "electron";

import t from "@/i18";

import loadWindow from "./loadWindow";
import webPreferences from "./webPreferences";

/**
 * 每张贴图独立于主窗口。等图片解码完成再显示，避免切换时出现空白窗口。
 * @param bounds 贴图在桌面上的初始位置和尺寸。
 * @returns 等待图片就绪的贴图窗口。
 */
export default function createPin(bounds: Rectangle): BrowserWindow {
  const win = new BrowserWindow({
    ...bounds,
    webPreferences,
    title: t("common:desktopPin"),
    frame: false,
    show: false,
    resizable: false,
    maximizable: false,
    fullscreenable: false,
    minimizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    roundedCorners: false,
    enableLargerThanScreen: true,
    acceptFirstMouse: true,
    transparent: true,
    backgroundColor: "#00000000"
  });

  loadWindow(win, "pin");

  return win;
}
