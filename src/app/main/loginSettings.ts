import {
  app
} from "electron";

import type {
  TLoginItem
} from "@/settings/schema";

/**
 * 按系统的登录项标识查询或更新开机启动状态。
 * @param enabled 指定是否开机启动，省略时仅查询。
 * @returns 系统回读的登录项状态。
 */
function loginSettings(enabled?: unknown): TLoginItem {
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
      loginSettings.flag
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

/**
 * 区分后台登录启动和用户主动打开的命令行参数。
 */
loginSettings.flag = "--desk-hub-login";

export default loginSettings;
