import {
  ipcRenderer
} from "electron";

import type {
  IImportPreview,
  TTransferKey
} from "@/shared/contracts/transfer";

const transfer = {
  exportCsv: (): Promise<boolean> => {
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
