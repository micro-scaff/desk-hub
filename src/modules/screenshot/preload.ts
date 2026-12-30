import {
  ipcRenderer
} from "electron";

import type {
  IPoint,
  IRect
} from "@/shared/utils/geometry";

import type ICaptureOptions from "./types/ICaptureOptions";
import bitmapCanvas from "./bitmapCanvas";

interface IFrameImage {
  bytes: Uint8Array<ArrayBuffer>;
  mime: "image/bmp" | "image/png";
}

interface IHints {
  windows?: IRect[];
  cursor?: IPoint;
}

interface ICaptureFrame extends IHints {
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

/**
 * 截图浮层通过专用通道获取图像并回传结果，取消时不携带图像数据。
 */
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
  selected: () => {
    ipcRenderer.send("capture:selected");
  },
  closeEmpty: () => {
    ipcRenderer.send("capture:close-empty");
  },
  onBackup: (callback: () => void) => {
    const backup = (): void => {
      callback();
    };

    ipcRenderer.on("capture:backup", backup);

    return () => {
      ipcRenderer.removeListener("capture:backup", backup);
    };
  },
  remember: (box: IRect) => {
    ipcRenderer.send("capture:remember", box);
  },
  refresh: async (): Promise<string> => {
    return imageSource(await ipcRenderer.invoke("capture:refresh"));
  },
  refreshFrame: async (): Promise<IHints & { source: string }> => {
    const data: IFrameImage & IHints = await ipcRenderer.invoke("capture:refresh");

    return {
      source: imageSource(data),
      windows: data.windows,
      cursor: data.cursor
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
        ...frame.windows && {
          windows: frame.windows,
          cursor: frame.cursor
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
