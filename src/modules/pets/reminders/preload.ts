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

  /**
   * 读取提醒状态，传入新设置时先保存再读取。
   * @param next 可选的新提醒设置。
   * @returns 提醒选项、可用状态和当前提醒卡片。
   */
  settings: (next?: IReminderSettings): Promise<ISnapshot> => {
    return ipcRenderer.invoke("pets:options", next);
  },

  /**
   * 向桌面同步主窗口内提醒卡片的交互状态。
   * @param token 当前提醒卡片的标识。
   * @param active 用户是否正在操作卡片。
   * @returns {void} 无返回值。
   */
  hold: (token: number, active: boolean): void => {
    ipcRenderer.send("pets:reminderFocus", token, active);
  },

  /**
   * 订阅主窗口内提醒卡片的交互状态。
   * @param callback 接收卡片标识和交互状态的回调。
   * @returns 取消状态订阅的函数。
   */
  onHold: (callback: (token: number, active: boolean) => void): (() => void) => {
    const listener = (_event: IpcRendererEvent, token: number, active: boolean): void => {
      callback(token, active);
    };

    ipcRenderer.on("pets:reminderFocus", listener);

    return () => {
      ipcRenderer.off("pets:reminderFocus", listener);
    };
  },

  /**
   * 将用户对提醒卡片的处理决定交给主进程。
   * @param token 被处理的卡片标识。
   * @param action 用户选择的操作。
   * @returns {void} 无返回值。
   */
  decide: (token: number, action: TDecision): void => {
    ipcRenderer.send("pets:decide", token, action);
  },

  /**
   * 监听当前提醒卡片的显示、更新与关闭。
   * @param callback 接收最新卡片的回调，卡片关闭时参数为空。
   * @returns 取消卡片订阅的函数。
   */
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
