/** 主进程与各个渲染页面之间的隔离桥接入口。 */
import {
  contextBridge,
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

import calendarHolidays from "@/modules/calendar/preload";
import homePresentation from "@/app/onboarding/preload";
import type {
  INote
} from "@/modules/notes/types";
import {
  notes
} from "@/modules/notes/preload";
import office from "@/shared/office/preload";
import scroll from "@/modules/scroll/preload";
import {
  pets
} from "@/modules/pets/preload";
import {
  capture
} from "@/modules/screenshot/preload";
import {
  pin
} from "@/modules/screenshot/pinPreload";
import {
  rename
} from "@/modules/rename/preload";
import type {
  ISettings,
  TLoginItem,
  TSettingsPatch
} from "@/settings/schema";
import type {
  TToolId,
  TPage
} from "@/shared/contracts/tools";
import type {
  TTransferKey
} from "@/shared/contracts/transfer";
import markdown from "@/shared/markdown/preload";

import type {
  IUpdateInfo
} from "../main/updater";
import transfer from "./transfer";
import onAgendaOpen from "./onAgendaOpen";
import output from "./output";

/** 只向页面传递消息内容，返回清理函数供组件卸载时移除同一个监听器。 */
function listen<T>(channel: string, callback: (value: T) => void): () => void {
  const handler = (_event: IpcRendererEvent, value: T): void => {
    return callback(value);
  };

  ipcRenderer.on(channel, handler);

  return () => {
    ipcRenderer.removeListener(channel, handler);
  };
}

const deskHub = {
  homePresentation,
  toolCompleted: (): void => {
    ipcRenderer.send("tool:completed");
  },
  language: (): Promise<"zh-CN" | "en-US"> => {
    return ipcRenderer.invoke("app:language");
  },
  calendarHolidays,
  onAgendaOpen,
  markdown,
  office,
  output,
  savePalette: (value:unknown):Promise<void> => {
    return ipcRenderer.invoke("settings:palette", value);
  },
  transfer,
  onImported: (callback: (keys: TTransferKey[]) => void) => {
    return listen("transfer:imported", callback);
  },
  capture: {
    ...capture,
    ...scroll
  },
  pin,
  rename,
  notes,
  pets,
  onNotes: (callback: (items: INote[]) => void) => {
    return listen("notes:changed", callback);
  },
  saveFile: (bytes: Uint8Array, name: string, mode?: "copy"): Promise<boolean> => {
    return ipcRenderer.invoke("file:export", bytes, name, mode);
  },
  mac: process.platform === "darwin",
  windows: process.platform === "win32",
  fnPressed: (): boolean => {
    return process.platform === "darwin" && ipcRenderer.sendSync("shortcut:fn") === true;
  },
  settings: (): Promise<ISettings> => {
    return ipcRenderer.invoke("settings:read");
  },
  loginItem: (enabled?: boolean): Promise<TLoginItem> => {
    return ipcRenderer.invoke("settings:login-item", enabled);
  },

  // 手动触发版本检查，返回当前版本与最新版本信息。
  checkForUpdates: (): Promise<IUpdateInfo> => {
    return ipcRenderer.invoke("update:check");
  },
  onUpdate: (callback: (info: IUpdateInfo) => void) => {
    return listen("update:result", callback);
  },
  openRelease: (): Promise<void> => {
    return ipcRenderer.invoke("update:open");
  },
  downloadUpdate: (version: string): Promise<void> => {
    return ipcRenderer.invoke("update:download", version);
  },
  installUpdate: (version: string): Promise<void> => {
    return ipcRenderer.invoke("update:install", version);
  },
  saveSettings: (prefs: TSettingsPatch): Promise<ISettings> => {
    return ipcRenderer.invoke("settings:save", prefs);
  },
  saveFavorites: (favorites: TToolId[]): Promise<ISettings> => {
    return ipcRenderer.invoke("settings:favorites", favorites);
  },
  onSettings: (callback: (prefs: ISettings) => void) => {
    return listen("settings:changed", callback);
  },
  shortcutAvailable: (): Promise<boolean> => {
    return ipcRenderer.invoke("shortcut:available");
  },
  navigationReady: (): void => {
    ipcRenderer.send("navigation:ready");
  },
  onNavigate: (callback: (page: TPage) => void) => {
    return listen("navigate", callback);
  },
  onExtract: (callback: (png: Uint8Array) => void) => {
    return listen("extract", callback);
  },
  readData: (key: TToolId): Promise<unknown> => {
    return ipcRenderer.invoke("data:read", key);
  },
  writeData: (key: TToolId, value: unknown): Promise<void> => {
    return ipcRenderer.invoke("data:write", key, value);
  },
  saveImage: (bytes: Uint8Array, format: "png" | "jpg"): Promise<boolean> => {
    return ipcRenderer.invoke("image:save", bytes, format);
  },
  copyImage: (bytes: Uint8Array): Promise<void> => {
    return ipcRenderer.invoke("image:copy", bytes);
  },
  pasteImage: (): Promise<Uint8Array | null> => {
    return ipcRenderer.invoke("image:paste");
  },
  copyText: (text: string): Promise<void> => {
    return ipcRenderer.invoke("text:copy", text);
  },
  recognize: (bytes: Uint8Array): Promise<string> => {
    return ipcRenderer.invoke("ocr:recognize", bytes);
  },
  cutout: (bytes: Uint8Array): Promise<Uint8Array> => {
    return ipcRenderer.invoke("portrait:cutout", bytes);
  }
};

contextBridge.exposeInMainWorld("deskHub", deskHub);

export type TDeskHub = typeof deskHub;
