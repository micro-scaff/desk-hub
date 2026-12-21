import {
  ipcRenderer
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";

import type ICaptureOptions from "./types/ICaptureOptions";
import bitmapCanvas from "./bitmapCanvas";

interface IFrameImage {
  bytes: Uint8Array<ArrayBuffer>;
  mime: "image/bmp" | "image/png";
}

interface ICaptureFrame {
  source: string;
  decoded?: HTMLCanvasElement;
  canExtract: boolean;
  scrolling: boolean;
  initial?: IRect;
}

/** 在预加载脚本里创建临时地址，避免整屏像素再跨一次 contextBridge。地址由浮层释放。 */
function imageSource({
  bytes, mime
}: IFrameImage): string {
  return URL.createObjectURL(new Blob([
    bytes
  ], {
    type: mime
  }));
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
  refresh: async (): Promise<string> => {
    return imageSource(await ipcRenderer.invoke("capture:refresh"));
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
  frame: async (): Promise<ICaptureFrame | undefined> => {
    const frame: (IFrameImage & Omit<ICaptureFrame, "source" | "decoded">) | undefined = await ipcRenderer.invoke("capture:frame");

    if (frame) {
      const decoded = !frame.scrolling && frame.mime === "image/bmp" ? bitmapCanvas(frame.bytes) : undefined;

      return {
        ...decoded ? {
          source: "",
          decoded
        } : {
          source: imageSource(frame)
        },
        canExtract: frame.canExtract,
        scrolling: frame.scrolling,
        initial: frame.initial
      };
    }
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
