import {
  ipcRenderer
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";

import type {
  IPinView,
  TPinCommand
} from "./types";

/** 请求只作用于发送消息的贴图，无需向页面提供其他窗口的标识。 */
export const pin = {
  create: (png: Uint8Array, box: IRect): Promise<void> => {
    return ipcRenderer.invoke("pin:create", png, box);
  },
  image: (): Promise<Uint8Array> => {
    return ipcRenderer.invoke("pin:image");
  },
  ready: (success: boolean) => {
    ipcRenderer.send("pin:ready", success);
  },
  move: (x: number, y: number) => {
    ipcRenderer.send("pin:move", x, y);
  },
  adjust: (command: TPinCommand, delta = 0): Promise<IPinView> => {
    return ipcRenderer.invoke("pin:adjust", command, delta);
  },
  close: () => {
    ipcRenderer.send("pin:close");
  },
  menu: () => {
    ipcRenderer.send("pin:menu");
  },
  onCommand: (callback: (command: TPinCommand) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, action: TPinCommand): void => {
      callback(action);
    };

    ipcRenderer.on("pin:command", handler);

    return () => {
      ipcRenderer.off("pin:command", handler);
    };
  }
};
