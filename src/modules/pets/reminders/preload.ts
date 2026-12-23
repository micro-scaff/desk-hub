import {
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

import type ICard from "./domain/ICard";
import type IReminderSettings from "../settings/IReminderSettings";
import type TDecision from "./domain/TDecision";

interface ISnapshot {
  options: IReminderSettings;
  available: boolean;
  card?: ICard;
}

/**
 * 隔离提醒操作与数据订阅，页面无需持有原始 IPC 事件。
 */
const reminders = {
  settings: (next?: IReminderSettings): Promise<ISnapshot> => {
    return ipcRenderer.invoke("pets:options", next);
  },
  hold: (token: number, active: boolean): void => {
    ipcRenderer.send("pets:reminderFocus", token, active);
  },
  onHold: (callback: (token: number, active: boolean) => void): (() => void) => {
    const listener = (_event: IpcRendererEvent, token: number, active: boolean): void => {
      callback(token, active);
    };

    ipcRenderer.on("pets:reminderFocus", listener);

    return () => {
      ipcRenderer.off("pets:reminderFocus", listener);
    };
  },
  decide: (token: number, action: TDecision): void => {
    ipcRenderer.send("pets:decide", token, action);
  },
  subscribe: (callback: (card?: ICard) => void): (() => void) => {
    const listener = (_event: IpcRendererEvent, card?: ICard): void => {
      callback(card);
    };

    ipcRenderer.on("pets:reminder", listener);

    return () => {
      ipcRenderer.off("pets:reminder", listener);
    };
  }
};

export default reminders;
