import {
  dialog
} from "electron";
import type {
  BrowserWindow
} from "electron";

import {
  basename
} from "node:path";

import {
  readIdentity
} from "./files";
import type {
  IRenameFile
} from "./files";

/**
 * 通过系统文件选择器选择文件，去重并按文件名自然排序。
 * @param parent 所属的应用窗口。
 * @returns 带身份标识的文件列表，取消或未选中文件时返回 undefined。
 */
export default async function pickFiles(parent: BrowserWindow): Promise<IRenameFile[] | undefined> {
  const result = await dialog.showOpenDialog(parent, {
    title: "选择要重命名的文件",
    properties: [
      "openFile",
      "multiSelections",
      "dontAddToRecent"
    ]
  });

  if (result.canceled || result.filePaths.length === 0) {
    return;
  }

  const paths = [
    ...new Set(result.filePaths)
  ];

  const collator = new Intl.Collator("zh-CN", {
    numeric: true
  });

  paths.sort((a, b) => {
    return collator.compare(basename(a), basename(b));
  });

  return Promise.all(paths.map(async path => {
    return {
      path,
      identity: await readIdentity(path)
    };
  }));
}
