/**
 * 将桌面互动与庭院的通用养成入口隔离，避免任意写入宠物档案。
 */
import {
  ipcRenderer
} from "electron";
import type {
  IpcRendererEvent
} from "electron";

import type {
  IPetHome,
  TPetKind,
  TCareAction
} from "../../types";
import type TMemoryEvent from "./TMemoryEvent";

/**
 * 仅允许提交一次照顾、一次互动记录或庭院的频率选择。
 */
const interaction = {

  /**
   * 只接收持续空闲与恢复使用两种状态。
   * @param callback 状态变更处理方法。
   * @returns 取消订阅的方法。
   */
  onIdle(callback: (idle: boolean) => void): () => void {
    const handle = (_event: IpcRendererEvent, idle: boolean): void => {
      callback(idle);
    };

    ipcRenderer.on("pets:idle", handle);

    return () => {
      ipcRenderer.off("pets:idle", handle);
    };
  },

  /**
   * 在当前桌面宠物的菜单中主动照顾。
   * @param kind 开启互动的桌面宠物。
   * @param action 需要结算的养成动作。
   * @returns 写入并同步完成的任务，状态不允许时拒绝。
   */
  care(kind: TPetKind, action: TCareAction): Promise<void> {
    return ipcRenderer.invoke("pets:desktopCare", kind, action);
  },

  /**
   * 将单次摘要交给主进程统计。
   * @param kind 参与互动的桌面宠物。
   * @param event 本次行为。
   * @returns 记录成功后完成的任务。
   */
  remember(kind: TPetKind, event: TMemoryEvent): Promise<void> {
    return ipcRenderer.invoke("pets:remember", kind, event);
  },

  /**
   * 在庭院设置所有桌宠的主动互动频率。
   * @param value 新的频率档位。
   * @returns 偏好同步完成的任务。
   */
  frequency(value: NonNullable<IPetHome["frequency"]>): Promise<void> {
    return ipcRenderer.invoke("pets:frequency", value);
  }
};

export default interaction;
