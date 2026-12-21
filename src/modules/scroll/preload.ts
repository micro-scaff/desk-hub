import {
  ipcRenderer
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";

const scroll = {
  scroll: (): Promise<Uint8Array | undefined> => {
    return ipcRenderer.invoke("capture:scroll");
  },
  region: (box: IRect) => {
    ipcRenderer.send("capture:region", box);
  },
  stopScroll: (save: boolean) => {
    ipcRenderer.send("scroll:stop", save);
  },
  onProgress: (callback: (message: string) => void) => {
    const receive = (_event: Electron.IpcRendererEvent, message: string): void => {
      callback(message);
    };

    ipcRenderer.on("scroll:progress", receive);
    ipcRenderer.send("scroll:ready");

    return () => {
      ipcRenderer.off("scroll:progress", receive);
    };
  }
};

export default scroll;
