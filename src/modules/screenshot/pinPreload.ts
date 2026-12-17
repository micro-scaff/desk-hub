import {
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

import type {
  IRect
} from "@/shared/utils/geometry";

import type {
  IPinView,
  TPinCommand
} from "./types";
import type IPinState from "./types/IPinState";
import type IPinPanel from "./types/IPinPanel";
import type TPinSource from "./types/TPinSource";
import type TPinManage from "./types/TPinManage";
import type TPinChange from "./types/TPinChange";

function listen<T>(name: string, callback: (value: T) => void): () => void {
  const handler = (_event: IpcRendererEvent, value: T): void => {
    callback(value);
  };

  ipcRenderer.on(name, handler);

  return () => {
    ipcRenderer.off(name, handler);
  };
}

/** 每张贴图只能读取自身。仅主窗口可以查询列表并发出跨窗口管理命令。 */
export const pin = {
  create: (png: Uint8Array, box: IRect): Promise<void> => {
    return ipcRenderer.invoke("pin:create", png, box);
  },
  add: (source: TPinSource): Promise<void> => {
    return ipcRenderer.invoke("pin:add", source);
  },
  image: (): Promise<Uint8Array> => {
    return ipcRenderer.invoke("pin:image");
  },
  state: (): Promise<IPinState> => {
    return ipcRenderer.invoke("pin:state");
  },
  panel: (): Promise<IPinPanel> => {
    return ipcRenderer.invoke("pin:panel");
  },
  manage: (command: TPinManage): Promise<void> => {
    return ipcRenderer.invoke("pin:manage", command);
  },
  change: (command: TPinChange): Promise<void> => {
    return ipcRenderer.invoke("pin:change", command);
  },
  workspace: (active: boolean): Promise<void> => {
    return ipcRenderer.invoke("pin:workspace", active);
  },
  ready: (success: boolean) => {
    ipcRenderer.send("pin:ready", success);
  },
  move: (x: number, y: number) => {
    ipcRenderer.send("pin:move", x, y);
  },
  passthrough: (active: boolean) => {
    ipcRenderer.send("pin:pass", active);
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
  onState: (callback: (value: IPinState) => void) => {
    return listen("pin:state", callback);
  },
  onUpdate: (callback: () => void) => {
    return listen("pin:update", callback);
  },
  onCommand: (callback: (command: TPinCommand) => void) => {
    return listen("pin:command", callback);
  }
};
