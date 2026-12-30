import {
  ipcRenderer
} from "electron";

import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";
import type IHistoryData from "@/shared/contracts/capture/IHistoryData";
import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";

interface ICacheStats {
  count: number;
  bytes: number;
}

/**
 * 截图输出与历史操作的主进程桥接。
 */
const output = {
  openLink: (text: string): Promise<void> => {
    return ipcRenderer.invoke("output:link", text);
  },
  settings: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:settings");
  },
  update: (changes: Partial<Omit<IOutputSettings, "directory" | "usingDefault">>): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:update", changes);
  },
  chooseDirectory: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:choose-directory");
  },
  openDirectory: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:open-directory");
  },
  resetDirectory: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:reset-directory");
  },
  history: (): Promise<IHistoryItem[]> => {
    return ipcRenderer.invoke("output:history");
  },
  cacheStats: (): Promise<ICacheStats> => {
    return ipcRenderer.invoke("output:cache-stats");
  },
  reveal: (id: string): Promise<void> => {
    return ipcRenderer.invoke("output:reveal", id);
  },
  onChanged: (callback: () => void) => {
    const changed = (): void => {
      callback();
    };

    ipcRenderer.on("output:changed", changed);

    return () => {
      ipcRenderer.removeListener("output:changed", changed);
    };
  },
  read: (id: string): Promise<IHistoryData> => {
    return ipcRenderer.invoke("output:read", id);
  },
  remove: (id: string): Promise<void> => {
    return ipcRenderer.invoke("output:remove", id);
  },
  finish: (
      action: "copy" | "save" | "quick" | "extract" | "draft" | "saveAs" | "backup",
      png: Uint8Array,
      draft?: string
  ): Promise<boolean> => {
    return ipcRenderer.invoke("output:finish", action, png, draft);
  }
};

export default output;
