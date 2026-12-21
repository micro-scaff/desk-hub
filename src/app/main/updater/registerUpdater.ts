import {
  app,
  dialog,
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

/**
 * 弹出「发现新版本」对话框，用户确认后打开发布页。
 *
 * @param parent 弹出对话框所依附的主窗口。
 * @param info 版本信息，latest 已保证非空。
 * @returns 用户点击「前往下载」并成功唤起浏览器时返回 true。
 */
async function promptUpdate(parent: BrowserWindow, info: IUpdateInfo): Promise<boolean> {
  const {
    response
  } = await dialog.showMessageBox(parent, {
    type: "info",
    title: "发现新版本",
    message: `DeskHub ${info.latest} 已发布，当前版本为 ${info.current}。`,
    detail: "点击“前往下载”打开发布页面，下载新版安装包后覆盖安装即可，数据不会丢失。",
    buttons: [
      "前往下载",
      "暂不更新"
    ],
    defaultId: 0,
    cancelId: 1
  });

  if (response === 0) {
    await shell.openExternal(info.url);

    return true;
  }

  return false;
}

/** 自动检查与手动检查共用一次请求和弹窗，静默检查失败不打扰用户。 */
export default function registerUpdater(main: BrowserWindow): void {
  let pending: Promise<IUpdateInfo> | undefined;

  async function run(): Promise<IUpdateInfo> {
    const info = await fetchLatest(app.getVersion());

    if (info.latest && !main.isDestroyed()) {
      await promptUpdate(main, info);
    }

    return info;
  }

  function check(): Promise<IUpdateInfo> {
    pending ??= run().finally(() => {
      pending = undefined;
    });

    return pending;
  }

  ipcMain.handle("update:check", check);
  const timer = setTimeout(() => {
    void check().catch(error => {
      console.warn("检查更新失败", error);
    });
  }, 5000);

  app.once("will-quit", () => {
    clearTimeout(timer);
  });
}
