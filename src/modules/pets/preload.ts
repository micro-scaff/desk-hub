/** 通过隔离的消息通道提供宠物档案、养成操作与桌面同步。 */
import {
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

import type {
  IPetHome,
  IPetReaction,
  TPetAction,
  TPetKind
} from "./types";
import type IAvatarSelection from "./contracts/IAvatarSelection";
import reminders from "./reminders/preload";

interface IStatus {
  failed: boolean;
  until: number;
  selected?: TPetKind;
}

type TChange = (home: IPetHome, kind: TPetKind, action: TPetAction, reaction?: IPetReaction) => void;

/** 庭院和桌面共用的受限操作。 */
export const pets = {
  avatars: {
    stage: (bytes: Uint8Array): Promise<string> => {
      return ipcRenderer.invoke("pets:stage", bytes);
    },
    discard: (id?: string): Promise<void> => {
      return ipcRenderer.invoke("pets:discard", id);
    },
    image: (id: string, still: boolean): Promise<Uint8Array> => {
      return ipcRenderer.invoke("pets:image", id, still);
    },
    save: (kind: TPetKind, selection: IAvatarSelection): Promise<void> => {
      return ipcRenderer.invoke("pets:avatar", kind, selection);
    }
  },
  reminders,

  /** 保存单只宠物的桌面缩放百分比，成功后广播更新。 */
  scale: (kind: TPetKind, percent: number): Promise<void> => {
    return ipcRenderer.invoke("pets:scale", kind, percent);
  },
  garden: (kind: TPetKind): Promise<void> => {
    return ipcRenderer.invoke("pets:garden", kind);
  },
  quiet: (quiet: boolean): Promise<void> => {
    return ipcRenderer.invoke("pets:quiet", quiet);
  },
  hit: (hit: boolean): void => {
    ipcRenderer.send("pets:hit", hit);
  },
  status: (): Promise<IStatus> => {
    return ipcRenderer.invoke("pets:status");
  },
  onStatus: (callback: () => void): (() => void) => {
    const handler = (): void => {
      callback();
    };

    ipcRenderer.on("pets:status", handler);

    return () => {
      ipcRenderer.off("pets:status", handler);
    };
  },

  /**
   * 读取两只宠物当前的成长状态。
   * @returns 结算到当前时间的完整档案。
   */
  read: (): Promise<IPetHome> => {
    return ipcRenderer.invoke("pets:read");
  },

  /**
   * 切换宠物或重新打开桌面时取回仍在进行的照顾动作。
   * @param kind 要查询的宠物。
   * @returns 本次照顾的展示信息，结束时为空。
   */
  reaction: (kind: TPetKind): Promise<IPetReaction | undefined> => {
    return ipcRenderer.invoke("pets:reaction", kind);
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
   * 订阅当前工作区内的右键目标点。
   * @param callback 使用浮层内的逻辑像素坐标。
   * @returns 取消订阅的方法。
   */
  onDestination: (callback: (x: number, y: number) => void): (() => void) => {
    const handler = (_event: IpcRendererEvent, x: number, y: number): void => {
      callback(x, y);
    };

    ipcRenderer.on("pets:destination", handler);

    return () => {
      ipcRenderer.off("pets:destination", handler);
    };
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
    const handler = (_event: IpcRendererEvent, ...args: Parameters<TChange>): void => {
      callback(...args);
    };

    ipcRenderer.on("pets:changed", handler);

    return () => {
      ipcRenderer.off("pets:changed", handler);
    };
  }
};
