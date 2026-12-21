import {
  ipcRenderer
} from "electron";

import type {
  IRenameBatch,
  IRenamePreview,
  IRenameRule
} from "./types";

/** 仅开放系统选择器授权后的规则操作，渲染进程不能传入源文件或目标路径。 */
export const rename = {
  pick: (): Promise<IRenameBatch | undefined> => {
    return ipcRenderer.invoke("rename:pick");
  },
  preview: (id: string, rule: IRenameRule | "undo", reviewing: boolean): Promise<IRenamePreview> => {
    return ipcRenderer.invoke("rename:preview", id, rule, reviewing);
  },
  discard: (id: string): void => {
    ipcRenderer.send("rename:discard", id);
  },
  commit: (id: string, ticket: string): Promise<IRenameBatch | undefined> => {
    return ipcRenderer.invoke("rename:commit", id, ticket);
  }
};
