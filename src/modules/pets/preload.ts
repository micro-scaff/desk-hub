/**
 * 通过隔离的消息通道提供宠物档案、养成操作与桌面同步。
 */
import {
  ipcRenderer
} from "electron";

import type {
  IPetHome,
  IPetReaction,
  TPetAction,
  TPetKind
} from "./types";
import type IAvatarSelection from "./contracts/IAvatarSelection";
import type IAvatarProps from "./contracts/IAvatarProps";
import subscribe from "./subscribe";
import reminders from "./reminders/preload";
import interaction from "./interaction/memory/preload";

interface IStatus {
  failed: boolean;
  until: number;
  selected?: TPetKind;
}

type TChange = (home: IPetHome, kind: TPetKind, action: TPetAction, reaction?: IPetReaction) => void;

type TPreview = IAvatarProps["stage"] | null;

/**
 * 庭院和桌面共用的受限操作。
 */
export const pets = {
  avatars: {

    /**
     * 保存当前宠物的卡通外观。
     * @param kind 宠物身份。
     * @param selection 通过预览的外观配置。
     * @returns 保存并广播外观变更的异步结果。
     */
    save: (kind: TPetKind, selection: IAvatarSelection): Promise<void> => {
      return ipcRenderer.invoke("pets:avatar", kind, selection);
    },

    /**
     * 临时在已打开的桌面浮层上预览猫咪。
     * @param stage 成长阶段，传入 null 结束预览。
     * @returns {void} 无返回值。
     */
    previewCat: (stage: TPreview): void => {
      ipcRenderer.send("pets:previewCat", stage);
    },

    /**
     * 先订阅再请求当前阶段，覆盖浮层重载和重新打开的情况。
     * @param callback 同步当前预览阶段，null 表示使用原外观。
     * @returns 取消订阅的方法。
     */
    onCatPreview: (callback: (stage: TPreview) => void): (() => void) => {
      const off = subscribe("pets:catPreview", callback);

      void ipcRenderer.invoke("pets:syncCatPreview").catch(console.warn);

      return off;
    }
  },
  reminders,
  interaction,

  /**
   * 保存单只宠物的桌面缩放百分比，成功后广播更新。
   * @param kind 调整大小的宠物种类。
   * @param percent 桌面显示比例，单位为百分比。
   * @returns 缩放设置保存并广播后完成的任务。
   */
  scale: (kind: TPetKind, percent: number): Promise<void> => {
    return ipcRenderer.invoke("pets:scale", kind, percent);
  },

  /**
   * 从桌面打开庭院并选中指定宠物。
   * @param kind 当前漫游的宠物种类。
   * @returns 主进程处理庭院切换请求后完成的任务。
   */
  garden: (kind: TPetKind): Promise<void> => {
    return ipcRenderer.invoke("pets:garden", kind);
  },

  /**
   * 暂时隐藏桌面宠物或提前结束安静时段。
   * @param quiet 是否开启半小时的安静时段。
   * @returns 安静状态更新后完成的任务。
   */
  quiet: (quiet: boolean): Promise<void> => {
    return ipcRenderer.invoke("pets:quiet", quiet);
  },

  /**
   * 通知主进程根据指针命中情况切换桌面层的鼠标穿透。
   * @param hit 指针是否位于可交互区域。
   * @returns {void} 无返回值。
   */
  hit: (hit: boolean): void => {
    ipcRenderer.send("pets:hit", hit);
  },

  /**
   * 读取桌面宠物状态，并取出本次打开庭院时待选中的宠物。
   * @returns 启动失败标记、安静截止时间和待选中的宠物。
   */
  status: (): Promise<IStatus> => {
    return ipcRenderer.invoke("pets:status");
  },

  /**
   * 监听桌面宠物运行状态的变化。
   * @param callback 通知页面重新读取状态的回调。
   * @returns 注销本次监听的函数。
   */
  onStatus: (callback: () => void): (() => void) => {
    return subscribe("pets:status", () => {
      callback();
    });
  },

  /**
   * 读取所有已领养宠物当前的成长状态。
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
   * @param kind 物种标识。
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
   * 订阅截图等仅允许展示的状态变更。
   * @param callback 是否需要暂停交互。
   * @returns 取消订阅的方法。
   */
  onPassive: (callback: (passive: boolean) => void): (() => void) => {
    return subscribe("pets:passive", callback);
  },

  /**
   * 订阅当前工作区内的右键目标点。
   * @param callback 使用浮层内的逻辑像素坐标。
   * @returns 取消订阅的方法。
   */
  onDestination: (callback: (x: number, y: number) => void): (() => void) => {
    return subscribe("pets:destination", callback);
  },

  /**
   * 监听桌面浮层本地坐标，不改变鼠标穿透状态。
   * @param callback 根据坐标判断是否悬停。
   * @returns 取消订阅的方法。
   */
  onCursor: (callback: (x: number, y: number) => void): (() => void) => {
    return subscribe("pets:cursor", callback);
  },

  /**
   * 订阅已保存的宠物变化，只把业务数据传入页面。
   * @param callback 同步档案及触发动作的回调。
   * @returns 取消本次订阅的函数。
   */
  onChange: (callback: TChange): (() => void) => {
    return subscribe("pets:changed", callback);
  }
};
