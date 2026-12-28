import {
  ipcRenderer
} from "electron";

import type {
  IImportPreview,
  TTransferKey
} from "@/shared/contracts/transfer";

/** 提供 Excel 导出和分步导入能力，沿用既有迁移 IPC 通道。 */
const transfer = {
  exportExcel: (): Promise<boolean> => {
    return ipcRenderer.invoke("transfer:export");
  },
  preview: (): Promise<IImportPreview | null> => {
    return ipcRenderer.invoke("transfer:preview");
  },
  apply: (token: string, keys: TTransferKey[]): Promise<void> => {
    return ipcRenderer.invoke("transfer:apply", token, keys);
  },
  cancel: (token: string): void => {
    ipcRenderer.send("transfer:cancel", token);
  }
};

export default transfer;
