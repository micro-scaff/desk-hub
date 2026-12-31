import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import loginSettings from "./loginSettings";

function openedAtLogin(): boolean {
  if (!app.isPackaged) {
    return false;
  }

  if (process.platform === "win32") {
    return process.argv.includes(loginSettings.flag);
  }

  try {
    return process.platform === "darwin" && app.getLoginItemSettings().wasOpenedAtLogin;
  } catch (error) {
    console.warn("无法判断登录启动状态", error);

    return false;
  }
}

/**
 * 处理开机启动、二次启动和系统激活事件。
 * @param main 主窗口。
 * @param showMain 用户主动打开应用时显示主窗口。
 * @param interacting 桌面浮层是否正在接收鼠标操作。
 * @returns {void} 无返回值。
 */
export default function registerLoginItem(main: BrowserWindow, showMain: () => void, interacting?: () => boolean): void {
  main.webContents.ipc.handle("settings:login-item", (_event, enabled: unknown) => {
    return loginSettings(enabled);
  });

  const background = openedAtLogin();

  if (background && app.dock) {
    app.dock.hide();
    main.once("show", () => {
      void app.dock?.show();
    });
  }

  app.on("second-instance", (_event, argv) => {
    if (process.platform !== "win32" || !argv.includes(loginSettings.flag)) {
      showMain();
    }
  });

  main.once("ready-to-show", () => {

    // macOS 首次启动也会发出 activate，加载完成后才响应用户再次打开应用。
    app.on("activate", () => {
      if (!interacting?.()) {
        showMain();
      }
    });

    if (!background) {
      showMain();
    }
  });
}
