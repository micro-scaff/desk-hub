import {
  ipcRenderer
} from "electron";

import type {
  INote
} from "./types";

export const notes = {
  open: (id?: string): Promise<void> => {
    return ipcRenderer.invoke("notes:open", id);
  },
  remove: (id: string): Promise<void> => {
    return ipcRenderer.invoke("notes:remove", id);
  },
  read: (): Promise<INote> => {
    return ipcRenderer.invoke("notes:read");
  },
  update: (note: INote): Promise<void> => {
    return ipcRenderer.invoke("notes:update", note);
  },
  close: () => {
    ipcRenderer.send("notes:close");
  }
};
