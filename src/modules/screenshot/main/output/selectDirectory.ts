import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import config from "./config";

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
