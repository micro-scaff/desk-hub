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

/**
 * 注册截图保存位置的读取、更改和打开操作，仅允许主窗口调用。
 * @param main 获取承载目录选择对话框的主窗口。
 * @param authorize 校验请求来源，来源无效时抛出错误。
 * @returns {void} 无返回值。
 */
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
