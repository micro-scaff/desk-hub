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

/** 保存和快存回退共用同一个原生对话框。无论是否成功都恢复临时隐藏的窗口。 */
export default async function saveImageAs(
    window: BrowserWindow,
    bytes: Uint8Array,
    format: "png" | "jpg",
    hideForSave?: (owner: BrowserWindow) => (() => void) | undefined,
    imageDirectory?: () => Promise<string>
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

  return true;
}
