import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import type {
  TLoginItem
} from "@/settings/schema";

const loginFlag = "--desk-hub-login";

function loginItem(enabled?: unknown): TLoginItem {
  if (enabled !== undefined && typeof enabled !== "boolean") {
    throw new TypeError("开机启动设置无效。");
  }

  if (process.platform !== "darwin" && process.platform !== "win32") {
    return "unsupported";
  }

  if (!app.isPackaged) {
    return "development";
  }

  // Windows 按完整命令行判断登录项，查询与注册必须使用相同的路径和参数。
  const options = process.platform === "win32" ? {
    path: process.execPath,
    args: [
      loginFlag
    ]
  } : {};

  if (enabled !== undefined) {
    app.setLoginItemSettings({
      ...options,
      openAtLogin: enabled
    });
  }

  const state = app.getLoginItemSettings(options);

  if (state.status === "requires-approval") {
    return "approval";
  }

  if (process.platform === "win32" && state.openAtLogin && state.executableWillLaunchAtLogin === false) {
    return "blocked";
  }

  return state.openAtLogin ? "enabled" : "disabled";
}

function openedAtLogin(): boolean {
  if (!app.isPackaged) {
    return false;
  }

  if (process.platform === "win32") {
    return process.argv.includes(loginFlag);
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
    return loginItem(enabled);
  });

  const background = openedAtLogin();

  if (background && app.dock) {
    app.dock.hide();
    main.once("show", () => {
      void app.dock?.show();
    });
  }

  app.on("second-instance", (_event, argv) => {
    if (process.platform !== "win32" || !argv.includes(loginFlag)) {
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
