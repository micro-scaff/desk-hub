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

/** 文件选择器返回的文件按名称自然排序，确保序号与列表中的顺序一致。 */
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
