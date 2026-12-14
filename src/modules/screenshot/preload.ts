import {
  ipcRenderer
} from "electron";

interface ICaptureFrame {
  png: Uint8Array;
  canExtract: boolean;
}

/** 截图浮层通过专用通道获取图像并回传结果，取消时不携带图像数据。 */
export const capture = {
  start: (): Promise<Uint8Array | undefined> => {
    return ipcRenderer.invoke("capture:start");
  },
  frame: (): Promise<ICaptureFrame> => {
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
