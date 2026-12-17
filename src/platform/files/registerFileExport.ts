import {
  BrowserWindow,
  dialog,
  ipcMain
} from "electron";

import {
  writeFile
} from "node:fs/promises";
import {
  extname
} from "node:path";

const formats = new Set([
  "pdf",
  "docx",
  "xlsx",
  "zip",
  "txt",
  "csv",
  "json",
  "png",
  "jpg",
  "jpeg",
  "webp"
]);

/** 页面仅提供建议文件名，实际写入位置始终由用户在原生对话框中选择。 */
export default function registerFileExport(): void {
  ipcMain.handle("file:export", async (event, bytes:Uint8Array, name:string) => {
    const owner = BrowserWindow.fromWebContents(event.sender);

    if(!owner || !(bytes instanceof Uint8Array) || bytes.length === 0 || typeof name !== "string") {
      throw new Error("导出内容为空或窗口已关闭。");
    }

    const extension = extname(name).slice(1).toLowerCase();

    if(!formats.has(extension)) {
      throw new Error("不支持此导出格式。");
    }

    const safeName = name.replaceAll(/[\\/:*?"<>|]/g, "_").replace(/^\.+/, "");

    const {
      canceled, filePath
    } = await dialog.showSaveDialog(owner, {
      title: "另存为",
      defaultPath: safeName,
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

    await writeFile(filePath, bytes);

    return true;
  });
}
