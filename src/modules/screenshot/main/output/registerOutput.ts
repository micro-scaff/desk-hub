import {
  app,
  BrowserWindow,
  dialog,
  shell,
  ipcMain
} from "electron";
import type {
  WebContents
} from "electron";

import {
  join
} from "node:path";

import saveImageAs from "@/platform/images/saveImageAs";
import webLink from "@/shared/contracts/capture/webLink";

import config from "./config";
import History from "./History";
import pngSize from "./pngSize";
import registerHistory from "./registerHistory";
import hideForSave from "./hideForSave";
import quickSave from "./quickSave";
import archiveOutput from "./archiveOutput";
import cleanupLegacyOutbox from "./cleanupLegacyOutbox";
import recordOutput from "./recordOutput";
import outputDirectory from "./outputDirectory";
import registerDirectory from "./registerDirectory";

/**
 * 注册截图输出、历史和目录操作，同一队列中只写入一次成图。
 * @param main 获取主窗口。
 * @param overlay 判断是否来自已就绪的普通截图浮层。
 */
export default function registerOutput(main: () => BrowserWindow, overlay: (id: number) => boolean): void {
  const root = join(app.getPath("userData"), "modules", "screenshot");

  config.open(root);
  cleanupLegacyOutbox(root);
  const history = new History(join(root, "history"));

  let pending = history.open().catch(() => {
    return undefined;
  });

  function run<T>(job: () => Promise<T>): Promise<T> {
    const result = pending.then(job);

    pending = result.then(
        () => {
          return undefined;
        },
        () => {
          return undefined;
        }
    );

    return result;
  }

  function authorize(sender: WebContents): void {
    if (main().isDestroyed() || sender !== main().webContents) {
      throw new Error("请在主窗口中操作。");
    }
  }

  function notify(): void {
    const win = main();

    if (!win.isDestroyed()) {
      win.webContents.send("output:changed");
    }
  }

  registerDirectory(main, authorize);
  registerHistory({
    history,
    run,
    authorize,
    notify
  });
  ipcMain.handle("output:update", ({
    sender
  }, changes) => {
    authorize(sender);
    config.update(changes);

    return outputDirectory.settings();
  });

  function archive(png: Uint8Array, action: string, draft?: string, captured = false, path?: string): Promise<void> {
    return run(async () => {
      await archiveOutput(history, png, action, draft, captured, path);
      notify();
    });
  }

  recordOutput.onScroll = (png, path) => {
    return archive(png, "scroll", undefined, false, path);
  };

  recordOutput.onPinned = (png, captured) => {
    void archive(png, "pin", undefined, captured).catch(() => {
      return dialog.showErrorBox("贴图已创建", "记录截图失败，请检查保存目录与磁盘空间。");
    });
  };

  ipcMain.handle("output:link", async ({
    sender
  }, value: unknown) => {
    const url = webLink(value);

    const win = BrowserWindow.fromWebContents(sender);

    if (!url || !win || (!overlay(sender.id) && (main().isDestroyed() || sender !== main().webContents))) {
      throw new Error("无法打开此链接。");
    }

    const {
      response
    } = await dialog.showMessageBox(win, {
      type: "question",
      message: "在默认浏览器中打开识别出的链接？",
      detail: url,
      buttons: [
        "取消",
        "打开链接"
      ],
      defaultId: 0,
      cancelId: 0
    });

    if (response === 1) {
      await shell.openExternal(url);
    }
  });

  ipcMain.handle("output:finish", async ({
    sender
  }, action: string, png: Uint8Array, draft?: string) => {
    const win = BrowserWindow.fromWebContents(sender);

    const captured = overlay(sender.id);

    if (!win || (!captured && (action === "backup" || main().isDestroyed() || sender !== main().webContents))) {
      throw new Error("截图窗口已关闭。");
    }

    pngSize(png);

    if (![
      "backup",
      "saveAs",
      "quick",
      "copy",
      "save",
      "extract",
      "draft"
    ].includes(action)) {
      throw new Error("无效操作。");
    }

    if (action === "draft" && (typeof draft !== "string" || !draft || draft.length > 32_000_000)) {
      throw new Error("副本过大或内容无效。");
    }

    let path: string | undefined;

    function saved(file: string): void {
      path = file;
    }

    if (action === "quick" && !(await quickSave(win, png, saved))) {
      return false;
    }

    if (action === "saveAs" && !(await saveImageAs(win, png, "png", hideForSave, outputDirectory.ensure, saved))) {
      return false;
    }

    await archive(png, action, action === "draft" ? draft : undefined, captured, path);

    return true;
  });
}
