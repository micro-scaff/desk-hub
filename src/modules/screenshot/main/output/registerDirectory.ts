import {
  ipcMain
} from "electron";
import type {
  BrowserWindow,
  WebContents
} from "electron";

import config from "./config";
import outputDirectory from "./outputDirectory";
import selectDirectory from "./selectDirectory";

/** 只允许主窗口操作保存位置，路径由系统提供或来自原生目录选择框。 */
export default function registerDirectory(main: () => BrowserWindow, authorize: (sender: WebContents) => void): void {
  ipcMain.handle("output:settings", ({
    sender
  }) => {
    authorize(sender);

    return outputDirectory.settings();
  });
  ipcMain.handle("output:choose-directory", async ({
    sender
  }) => {
    authorize(sender);
    await selectDirectory(main());

    return outputDirectory.settings();
  });
  ipcMain.handle("output:reset-directory", ({
    sender
  }) => {
    authorize(sender);
    config.selectDirectory("");

    return outputDirectory.settings();
  });
  ipcMain.handle("output:open-directory", async ({
    sender
  }) => {
    authorize(sender);

    try {
      await outputDirectory.open();
    } catch {
      throw new Error("无法打开截图保存目录，请检查权限或更改目录。");
    }

    return outputDirectory.settings();
  });
}
