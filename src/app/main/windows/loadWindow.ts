import {
  app
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  join
} from "node:path";

/** 限制窗口导航，开发服务器和本地构建入口都通过同一个参数选择截图浮层。 */
export default function loadWindow(window: BrowserWindow, view?: "note" | "overlay" | "scrollBar" | "pin"): void {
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
