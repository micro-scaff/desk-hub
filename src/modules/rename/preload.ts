import {
  ipcRenderer
} from "electron";

import type {
  IRenameBatch,
  IRenameRow,
  IRenameRule
} from "./types";

/** 仅开放系统选择器授权后的规则操作，渲染进程不能传入源文件或目标路径。 */
export const rename = {
  pick: (): Promise<IRenameBatch | undefined> => {
    return ipcRenderer.invoke("rename:pick");
  },
  preview: (id: string, rule: IRenameRule): Promise<IRenameRow[]> => {
    return ipcRenderer.invoke("rename:preview", id, rule);
  },
  apply: (id: string, rule: IRenameRule): Promise<IRenameBatch | undefined> => {
    return ipcRenderer.invoke("rename:apply", id, rule);
  },
  undo: (id: string): Promise<IRenameBatch | undefined> => {
    return ipcRenderer.invoke("rename:undo", id);
  }
};
