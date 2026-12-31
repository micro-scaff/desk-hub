import {
  BrowserWindow,
  dialog,
  ipcMain
} from "electron";

import {
  extname
} from "node:path";

import t from "@/i18";
import imageSavePath from "@/platform/images/imageSavePath";

import saveExport from "./saveExport";
import suggestedFileName from "./suggestedFileName";

const textFormats = new Set([
  "txt",
  "srt",
  "vtt"
]);

const imageFormats = new Set([
  "png",
  "jpg",
  "jpeg",
  "webp"
]);

const formats = new Set([
  ...imageFormats,
  "pdf",
  "docx",
  "xlsx",
  "zip",
  ...textFormats,
  "csv",
  "json"
]);

/**
 * 注册导出服务，实际写入位置由用户在原生对话框中选择。
 * @param imageDirectory 可选的图片初始目录。
 * @param onExported 独立导出成功的通知，已产出的结果另存副本时跳过。
 * @returns {void} 无返回值。
 */
export default function registerFileExport(imageDirectory?: () => Promise<string>, onExported?: () => void): void {
  ipcMain.handle("file:export", async (event, bytes:Uint8Array, name:string, mode?: "copy") => {
    const owner = BrowserWindow.fromWebContents(event.sender);

    if(!owner || !(bytes instanceof Uint8Array) || bytes.length === 0 || typeof name !== "string") {
      throw new Error("导出内容为空或窗口已关闭。");
    }

    const extension = extname(name).slice(1).toLowerCase();

    if(!formats.has(extension)) {
      throw new Error("不支持此导出格式。");
    }

    const defaultPath = imageFormats.has(extension)
      ? await imageSavePath(extension, imageDirectory)
      : suggestedFileName(name, textFormats.has(extension));

    const {
      canceled, filePath
    } = await dialog.showSaveDialog(owner, {
      title: t("common:saveAs"),
      defaultPath,
      filters: [
        {
          name: extension.toUpperCase(),
          extensions: [
            extension
          ]
        }
      ]
    });

    if(canceled || !filePath) {
      return false;
    }

    await saveExport(filePath, bytes);

    if (mode !== "copy") {
      onExported?.();
    }

    return true;
  });
}
