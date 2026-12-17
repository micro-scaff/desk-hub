import {
  ipcRenderer
} from "electron";

import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";
import type IHistoryData from "@/shared/contracts/capture/IHistoryData";
import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";

const output = {
  openLink: (text: string): Promise<void> => {
    return ipcRenderer.invoke("output:link", text);
  },
  settings: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:settings");
  },
  update: (changes: Partial<Omit<IOutputSettings, "directory" | "application">>): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:update", changes);
  },
  choose: (kind: "application" | "directory"): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:choose", kind);
  },
  history: (): Promise<IHistoryItem[]> => {
    return ipcRenderer.invoke("output:history");
  },
  read: (id: string): Promise<IHistoryData> => {
    return ipcRenderer.invoke("output:read", id);
  },
  remove: (id: string): Promise<void> => {
    return ipcRenderer.invoke("output:remove", id);
  },
  finish: (
      action: "copy" | "save" | "quick" | "send" | "extract" | "draft",
      png: Uint8Array,
      draft?: string
  ): Promise<boolean> => {
    return ipcRenderer.invoke("output:finish", action, png, draft);
  }
};

export default output;
