import {
  app,
  ipcMain,
  shell
} from "electron";
import type {
  BrowserWindow
} from "electron";

import type {
  IUpdateInfo
} from "./IUpdateInfo";
import fetchLatest from "./fetchLatest";

/** 自动与手动检查共享请求。主进程保留验证过的发布页，用户主动点击才打开。 */
export default function registerUpdater(main: BrowserWindow): void {
  let pending: Promise<IUpdateInfo> | undefined;

  let release: IUpdateInfo | undefined;

  function check(): Promise<IUpdateInfo> {
    pending ??= fetchLatest(app.getVersion()).then(info => {
      release = info;

      if (!main.isDestroyed()) {
        main.webContents.send("update:result", info);
      }

      return info;
    }).finally(() => {
      pending = undefined;
    });

    return pending;
  }

  ipcMain.handle("update:check", check);
  ipcMain.handle("update:open", async ({
    sender
  }) => {
    if (main.isDestroyed() || main.webContents !== sender || !release?.latest) {
      throw new Error("没有可用的发布页。");
    }

    await shell.openExternal(release.url);
  });

  const timer = setTimeout(() => {
    void check().catch(error => {
      console.warn("检查更新失败", error);
    });
  }, 5000);

  app.once("will-quit", () => {
    clearTimeout(timer);
  });
}
