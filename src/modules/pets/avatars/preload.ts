import {
  ipcRenderer
} from "electron";

import type {
  TPetKind
} from "../types";
import type IAvatarSelection from "./contracts/IAvatarSelection";

/**
 * 受管图片和形象配置的进程桥接，不向渲染器暴露磁盘路径。
 */
const avatars = {
  stage: (bytes: Uint8Array): Promise<string> => {
    return ipcRenderer.invoke("pets:stage", bytes);
  },
  discard: (id?: string): Promise<void> => {
    return ipcRenderer.invoke("pets:discard", id);
  },
  image: (id: string, still: boolean): Promise<Uint8Array> => {
    return ipcRenderer.invoke("pets:image", id, still);
  },
  save: (kind: TPetKind, selection: IAvatarSelection): Promise<void> => {
    return ipcRenderer.invoke("pets:avatar", kind, selection);
  }
};

export default avatars;
