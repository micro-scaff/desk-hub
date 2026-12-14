import {
  BrowserWindow,
  clipboard,
  dialog,
  ipcMain,
  nativeImage
} from "electron";

import {
  writeFile
} from "node:fs/promises";

import validateImage from "./validateImage";

/** 剪贴板和文件写入都由主进程执行，保存对话框归属于发起请求的窗口。 */
export default function registerImageIo(): void {
  ipcMain.handle("image:copy", (_event, bytes: Uint8Array) => {
    validateImage(bytes);
    const image = nativeImage.createFromBuffer(Buffer.from(bytes));

    if (image.isEmpty()) {
      throw new Error("图片无法解码");
    }

    clipboard.writeImage(image);
  });

  ipcMain.handle("image:paste", () => {
    const image = clipboard.readImage();

    return image.isEmpty() ? null : image.toPNG();
  });

  ipcMain.handle("text:copy", (_event, text: string) => {
    return clipboard.writeText(text);
  });

  ipcMain.handle("image:save", async (event, bytes: Uint8Array, format: string) => {
    validateImage(bytes);
    const window = BrowserWindow.fromWebContents(event.sender);

    if (!window || (format !== "png" && format !== "jpg")) {
      return false;
    }

    const result = await dialog.showSaveDialog(window, {
      title: "保存图片",
      defaultPath: `DeskHub-${Date.now()}.${format}`,
      filters: [
        {
          name: format.toUpperCase(),
          extensions: [
            format
          ]
        }
      ]
    });

    if (!result.filePath || result.canceled) {
      return false;
    }

    await writeFile(result.filePath, bytes);

    return true;
  });
}
