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
import hideForSave from "./hideForSave";
import quickSave from "./quickSave";
import archiveOutput from "./archiveOutput";
import cleanupLegacyOutbox from "./cleanupLegacyOutbox";
import recordOutput from "./recordOutput";
import outputDirectory from "./outputDirectory";
import registerDirectory from "./registerDirectory";

/**
 * 注册截图输出、历史和目录操作，通过队列串行处理成图归档。
 * @param main 获取应用主窗口。
 * @param overlay 根据发送方编号判断请求是否来自已就绪的普通截图浮层。
 * @returns {void} 无返回值。
 */
export default function registerOutput(main: () => BrowserWindow, overlay: (id: number) => boolean): void {
  const root = join(app.getPath("userData"), "modules", "screenshot");

  config.open(root);
  cleanupLegacyOutbox(root);
  const history = new History(join(root, "history"));

  let pending = history.open(config.get().days).catch(() => {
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

  registerDirectory(main, authorize);
  ipcMain.handle("output:update", async ({
    sender
  }, changes) => {
    authorize(sender);
    const prefs = config.update(changes);

    await run(() => {
      return history.trim(prefs.days);
    });

    return outputDirectory.settings();
  });
  ipcMain.handle("output:history", ({
    sender
  }) => {
    authorize(sender);

    return run(async () => {
      await history.trim(config.get().days);

      return history.list();
    });
  });
  ipcMain.handle("output:read", ({
    sender
  }, id: string) => {
    authorize(sender);

    return run(() => {
      return history.read(id);
    });
  });
  ipcMain.handle("output:remove", ({
    sender
  }, id: string) => {
    authorize(sender);

    return run(() => {
      return history.remove(id);
    });
  });

  function archive(png: Uint8Array, action: string, draft?: string, captured = false): Promise<void> {
    return run(() => {
      return archiveOutput(history, png, action, draft, captured);
    });
  }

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

    if (action === "quick" && !(await quickSave(win, png))) {
      return false;
    }

    if (action === "saveAs" && !(await saveImageAs(win, png, "png", hideForSave, outputDirectory.ensure))) {
      return false;
    }

    await archive(png, action, action === "draft" ? draft : undefined, captured);

    return true;
  });
}
