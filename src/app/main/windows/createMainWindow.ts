import {
  app,
  BrowserWindow,
  Menu
} from "electron";

import captureShortcut from "@/platform/shortcuts/captureShortcut";

import webPreferences from "./webPreferences";

const mac = process.platform === "darwin";

/**
 * 创建应用主窗口并处理关闭窗口和退出应用的区别。
 * @param shouldHide 用户关闭主窗口时判断是否保留后台运行的函数。
 * @returns 初始隐藏的主窗口。
 */
export default function createMainWindow(shouldHide: () => boolean): BrowserWindow {
  const main = new BrowserWindow({
    title: "DeskHub",
    width: 1152,
    height: 740,
    minWidth: 960,
    minHeight: 660,
    show: false,
    backgroundColor: "#F7F7FA",
    autoHideMenuBar: true,
    titleBarStyle: mac ? "hiddenInset" : "default",
    webPreferences
  });

  // 主动退出应用时必须允许窗口关闭，只有用户单独关闭窗口时才检查常驻设置。
  let quitting = false;

  app.on("before-quit", () => {
    quitting = true;
  });
  main.on("close", event => {
    if (quitting) {
      return;
    }

    if (shouldHide()) {
      event.preventDefault();
      main.hide();
    } else {
      app.quit();
    }
  });

  if (mac) {
    main.webContents.ipc.on("shortcut:fn", event => {
      event.returnValue = main.isFocused() && captureShortcut.fnPressed();
    });
  } else {
    Menu.setApplicationMenu(null);
  }

  return main;
}
