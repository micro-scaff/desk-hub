import {
  BrowserWindow,
  clipboard,
  ipcMain,
  nativeImage
} from "electron";

import saveImageAs from "./saveImageAs";
import validateImage from "./validateImage";

/**
 * 剪贴板和文件写入都由主进程执行，保存对话框归属于发起请求的窗口。
 * @param hideForSave 在保存期间隐藏指定窗口并返回恢复方法的回调。
 * @param imageDirectory 查询当前图片保存目录的函数。
 * @returns {void} 无返回值。
 */
export default function registerImageIo(
    hideForSave?: (owner: BrowserWindow) => (() => void) | undefined,
    imageDirectory?: () => Promise<string>
): void {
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

    return saveImageAs(window, bytes, format, hideForSave, imageDirectory);
  });
}
