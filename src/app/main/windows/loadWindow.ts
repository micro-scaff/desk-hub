/**
 * 使用统一的加载入口和导航限制打开桌面窗口。
 */
import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  join
} from "node:path";

/**
 * 在开发和打包环境中按同一查询参数选择渲染页面。
 * @param window 等待加载的窗口。
 * @param view 独立页面标识，主窗口省略此参数。
 * @returns {void} 无返回值。
 */
export default function loadWindow(window: BrowserWindow, view?: "note" | "overlay" | "scrollBar" | "pin" | "pets" | "recordBar" | "recordOverlay"): void {
  window.webContents.setWindowOpenHandler(() => {
    return {
      action: "deny"
    };
  });
  window.webContents.on("will-navigate", event => {
    return event.preventDefault();
  });
  const devUrl = process.env.ELECTRON_RENDERER_URL;

  if (!app.isPackaged && devUrl) {
    void window.loadURL(devUrl + (view ? `?${view}=1` : ""));
  } else {
    void window.loadFile(join(__dirname, "../renderer/index.html"), {
      query: view ? {
        [view]: "1"
      } : {}
    });
  }
}
