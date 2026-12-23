/** 通过隔离的消息通道提供宠物档案、养成操作与桌面同步。 */
import {
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

import type {
  IPetHome,
  TPetAction,
  TPetKind
} from "./types";

type TChange = (home: IPetHome, kind: TPetKind, action: TPetAction) => void;

export const pets = {

  /**
   * 读取两只宠物当前的成长状态。
   * @returns 结算到当前时间的完整档案。
   */
  read: (): Promise<IPetHome> => {
    return ipcRenderer.invoke("pets:read");
  },

  /**
   * 请求主进程应用单次互动。
   * @param kind 猫咪或小狗。
   * @param action 本次养成操作。
   * @param name 改名时提供的新名称。
   * @returns 写入成功后的完整档案。
   */
  update: (kind: TPetKind, action: TPetAction, name?: string): Promise<IPetHome> => {
    return ipcRenderer.invoke("pets:update", kind, action, name);
  },

  /**
   * 通知主进程桌面层已完成首次绘制，加载失败时释放窗口。
   * @param success 桌面宠物是否成功加载，默认为真。
   * @returns {void} 无返回值。
   */
  ready: (success = true): void => {
    ipcRenderer.send("pets:ready", success);
  },

  /**
   * 监听桌面浮层本地坐标，不改变鼠标穿透状态。
   * @param callback 根据坐标判断是否悬停。
   * @returns 取消订阅的方法。
   */
  onCursor: (callback: (x: number, y: number) => void): (() => void) => {
    const handler = (_event: IpcRendererEvent, x: number, y: number): void => {
      callback(x, y);
    };

    ipcRenderer.on("pets:cursor", handler);

    return () => {
      ipcRenderer.off("pets:cursor", handler);
    };
  },

  /**
   * 订阅已保存的宠物变化，只把业务数据传入页面。
   * @param callback 同步档案及触发动作的回调。
   * @returns 取消本次订阅的函数。
   */
  onChange: (callback: TChange): (() => void) => {
    const handler = (_event: IpcRendererEvent, home: IPetHome, kind: TPetKind, action: TPetAction): void => {
      callback(home, kind, action);
    };

    ipcRenderer.on("pets:changed", handler);

    return () => {
      ipcRenderer.off("pets:changed", handler);
    };
  }
};
