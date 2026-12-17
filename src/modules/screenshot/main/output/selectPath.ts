import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import config from "./config";

export default async function selectPath(owner: BrowserWindow, kind: "application" | "directory"): Promise<boolean> {
  const isDir = kind === "directory";

  if (!isDir && kind !== "application") {
    throw new Error("请选择文件类型。");
  }

  const extension = process.platform === "darwin" ? "app" : "exe";

  const {
    canceled, filePaths
  } = await dialog.showOpenDialog(owner, {
    title: isDir ? "选择截图保存目录" : "选择接收截图的应用",
    properties: isDir ? [
      "openDirectory",
      "createDirectory"
    ] : [
      "openFile"
    ],
    filters: isDir
      ? []
      : [
        {
          name: "应用程序",
          extensions: [
            extension
          ]
        }
      ]
  });

  const [
    path
  ] = filePaths;

  if (canceled || !path) {
    return false;
  }

  if (!isDir && !path.toLowerCase().endsWith(`.${extension}`)) {
    throw new Error("请选择本机应用。");
  }

  config.select(kind, path);

  return true;
}
