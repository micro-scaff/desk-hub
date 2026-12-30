import {
  ipcRenderer
} from "electron";

import type {
  INote
} from "./types";

/**
 * 在主窗口和独立便签窗口之间传递打开、读取、保存、关闭及删除请求。
 */
export const notes = {

  /**
   * 打开或聚焦指定便签，未指定编号时新建便签。
   * @param id 要打开的便签编号。
   * @returns {Promise<void>} 主进程处理打开请求后完成。
   */
  open: (id?: string): Promise<void> => {
    return ipcRenderer.invoke("notes:open", id);
  },

  /**
   * 请求删除主窗口中选定的便签。
   * @param id 待删除的便签编号。
   * @returns {Promise<void>} 主进程完成删除后结束。
   */
  remove: (id: string): Promise<void> => {
    return ipcRenderer.invoke("notes:remove", id);
  },

  /**
   * 读取当前便签窗口绑定的记录。
   * @returns 正文、颜色、置顶状态等便签数据。
   */
  read: (): Promise<INote> => {
    return ipcRenderer.invoke("notes:read");
  },

  /**
   * 保存当前窗口编辑的便签。
   * @param note 包含正文与显示偏好的便签记录。
   * @returns {Promise<void>} 保存完成后结束。
   */
  update: (note: INote): Promise<void> => {
    return ipcRenderer.invoke("notes:update", note);
  },

  /**
   * 请求关闭当前便签窗口并保留存档。
   * @returns {void} 无返回值。
   */
  close: () => {
    ipcRenderer.send("notes:close");
  }
};
