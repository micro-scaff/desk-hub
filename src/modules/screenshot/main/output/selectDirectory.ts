import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import config from "./config";

/**
 * 通过系统目录选择框更改截图保存位置。
 * @param owner 承载目录选择对话框的窗口。
 * @returns 是否已选择并保存新的目录。
 */
export default async function selectDirectory(owner: BrowserWindow): Promise<boolean> {
  const {
    canceled, filePaths
  } = await dialog.showOpenDialog(owner, {
    title: "选择截图保存目录",
    properties: [
      "openDirectory",
      "createDirectory"
    ]
  });

  const [
    path
  ] = filePaths;

  if (canceled || !path) {
    return false;
  }

  config.selectDirectory(path);

  return true;
}
