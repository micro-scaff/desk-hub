import {
  ipcRenderer
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";

import type ICaptureOptions from "./types/ICaptureOptions";

interface ICaptureFrame {
  bytes: Uint8Array<ArrayBuffer>;
  mime: "image/bmp" | "image/png";
  canExtract: boolean;
  scrolling: boolean;
  initial?: IRect;
}

/** 截图浮层通过专用通道获取图像并回传结果，取消时不携带图像数据。 */
export const capture = {
  start: (options?: ICaptureOptions): Promise<Uint8Array | undefined> => {
    return ipcRenderer.invoke("capture:start", options);
  },
  abortDelay: () => {
    ipcRenderer.send("capture:abort-delay");
  },
  onCountdown: (callback: (seconds: number) => void) => {
    const receive = (_event: Electron.IpcRendererEvent, seconds: number): void => {
      callback(seconds);
    };

    ipcRenderer.on("capture:countdown", receive);

    return () => {
      ipcRenderer.off("capture:countdown", receive);
    };
  },
  remember: (box: IRect) => {
    ipcRenderer.send("capture:remember", box);
  },
  refresh: (): Promise<Pick<ICaptureFrame, "bytes" | "mime">> => {
    return ipcRenderer.invoke("capture:refresh");
  },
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
  },
  frame: (): Promise<ICaptureFrame | undefined> => {
    return ipcRenderer.invoke("capture:frame");
  },
  ready: () => {
    return ipcRenderer.send("capture:ready");
  },
  cancel: () => {
    return ipcRenderer.send("capture:finish");
  },
  finish: (png: Uint8Array, extract = false) => {
    return ipcRenderer.send("capture:finish", png, extract);
  }
};
