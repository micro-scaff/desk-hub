import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  writeFile
} from "node:fs/promises";

import t from "@/i18";

import imageSavePath from "./imageSavePath";

/**
 * 在用户指定的位置写入图片，无论是否成功都恢复临时隐藏的窗口。
 * @param window 发起保存的窗口。
 * @param bytes 图片数据。
 * @param format 目标文件格式。
 * @param hideForSave 临时隐藏浮层的回调。
 * @param imageDirectory 默认目录提供方法。
 * @param onSaved 仅在写入成功后向主进程调用方提供路径。
 * @returns 是否完成保存。
 */
export default async function saveImageAs(
    window: BrowserWindow,
    bytes: Uint8Array,
    format: "png" | "jpg",
    hideForSave?: (owner: BrowserWindow) => (() => void) | undefined,
    imageDirectory?: () => Promise<string>,
    onSaved?: (path: string) => void
): Promise<boolean> {
  const options = {
    title: t("common:saveImage"),
    defaultPath: await imageSavePath(format, imageDirectory),
    filters: [
      {
        name: format.toUpperCase(),
        extensions: [
          format
        ]
      }
    ]
  };

  const restore = hideForSave?.(window);

  let result: Electron.SaveDialogReturnValue;

  try {
    result = await (restore ? dialog.showSaveDialog(options) : dialog.showSaveDialog(window, options));
  } finally {
    restore?.();
  }

  if (!result.filePath || result.canceled) {
    return false;
  }

  await writeFile(result.filePath, bytes);
  onSaved?.(result.filePath);

  return true;
}
