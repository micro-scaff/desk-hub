import {
  ipcRenderer
} from "electron";

interface ICaptureFrame {
  png: Uint8Array;
  canExtract: boolean;
}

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
