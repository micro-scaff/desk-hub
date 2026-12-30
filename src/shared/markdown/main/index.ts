import {
  app,
  ipcMain,
  shell
} from "electron";
import type {
  BrowserWindow,
  IpcMainInvokeEvent,
  WebContents
} from "electron";

import {
  join
} from "node:path";

import webLink from "@/shared/contracts/capture/webLink";

import isMarkdownImage from "../utils/isMarkdownImage";
import markdownImages from "./markdownImages";

/**
 * 为获准的窗口注册 Markdown 图片和外部链接处理通道。
 * @param main 应用主窗口。
 * @param isNoteWindow 判断发起请求的网页是否属于已登记的便签窗口。
 * @returns {void} 无返回值。
 */
export default function registerMarkdown(main: BrowserWindow, isNoteWindow: (sender: WebContents) => boolean): void {
  const root = join(app.getPath("userData"), "resources");

  const contents = main.webContents;

  function authorize(event: IpcMainInvokeEvent, mainOnly = false): void {
    const {
      sender, senderFrame
    } = event;

    const allowed = sender === contents || (!mainOnly && isNoteWindow(sender));

    if (!allowed || sender.isDestroyed() || !senderFrame || senderFrame !== sender.mainFrame) {
      throw new Error(mainOnly ? "请在主窗口打开图片目录。" : "请在主窗口或便签中操作。");
    }
  }

  ipcMain.handle("markdown:open-images", async event => {
    authorize(event, true);
    const folder = await markdownImages.ensureImages(root);

    const error = await shell.openPath(folder);

    if (error) {
      throw new Error(error);
    }
  });

  ipcMain.handle("markdown:open-link", async (event, value: string) => {
    authorize(event);
    const url = webLink(value);

    if (!url) {
      throw new Error("仅支持不含账号或密码的 HTTP 和 HTTPS 网页链接。");
    }

    await shell.openExternal(url);
  });

  let saving = 0;

  ipcMain.handle("markdown:save-image", async (event, bytes: Uint8Array) => {
    authorize(event);

    if (saving >= 2) {
      throw new Error("正在保存图片，请稍后重试。");
    }

    saving += 1;

    try {
      return await markdownImages.save(root, bytes);
    } finally {
      saving -= 1;
    }
  });

  // 预览多张图片时逐张读取，避免同时分配多份 PNG 和像素缓冲区。
  let reading = Promise.resolve();

  ipcMain.handle("markdown:read-image", (event, path: string) => {
    authorize(event);

    if (!isMarkdownImage(path)) {
      throw new Error("图片路径无效。");
    }

    const result = reading.then(() => {
      return markdownImages.read(root, path);
    });

    reading = result.then(() => {
      return undefined;
    }, () => {
      return undefined;
    });

    return result;
  });
}
