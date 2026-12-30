import {
  ipcRenderer
} from "electron";

import type IOutputSettings from "@/shared/contracts/capture/IOutputSettings";
import type IHistoryData from "@/shared/contracts/capture/IHistoryData";
import type IHistoryItem from "@/shared/contracts/capture/IHistoryItem";

/**
 * 截图输出与历史操作的主进程桥接。
 */
const output = {

  /**
   * 请求主进程校验识别结果并在默认浏览器中打开网页。
   * @param text 识别出的网页地址。
   * @returns 系统处理打开请求后完成的任务。
   */
  openLink: (text: string): Promise<void> => {
    return ipcRenderer.invoke("output:link", text);
  },

  /**
   * 读取截图保存位置与输出偏好。
   * @returns 当前生效的输出设置。
   */
  settings: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:settings");
  },

  /**
   * 仅更新本次修改的截图输出选项。
   * @param changes 保存目录以外的设置变更。
   * @returns 合并后的完整输出设置。
   */
  update: (changes: Partial<Omit<IOutputSettings, "directory" | "usingDefault">>): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:update", changes);
  },

  /**
   * 通过系统对话框选择截图保存目录。
   * @returns 选择后的输出设置，取消时保留原设置。
   */
  chooseDirectory: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:choose-directory");
  },

  /**
   * 在系统文件管理器中打开截图保存目录。
   * @returns 打开目录时使用的输出设置。
   */
  openDirectory: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:open-directory");
  },

  /**
   * 将截图保存位置恢复为默认目录。
   * @returns 恢复默认目录后的输出设置。
   */
  resetDirectory: (): Promise<IOutputSettings> => {
    return ipcRenderer.invoke("output:reset-directory");
  },

  /**
   * 请求截图历史列表，按需另行读取图片。
   * @returns 可供浏览的历史记录摘要。
   */
  history: (): Promise<IHistoryItem[]> => {
    return ipcRenderer.invoke("output:history");
  },

  /**
   * 读取指定历史记录的图片与编辑数据。
   * @param id 历史记录标识。
   * @returns 用于重新打开截图的完整数据。
   */
  read: (id: string): Promise<IHistoryData> => {
    return ipcRenderer.invoke("output:read", id);
  },

  /**
   * 请求删除一条截图历史记录。
   * @param id 要移除的记录标识。
   * @returns 主进程完成删除的任务。
   */
  remove: (id: string): Promise<void> => {
    return ipcRenderer.invoke("output:remove", id);
  },

  /**
   * 将编辑结果交给主进程执行指定的截图输出操作。
   * @param action 复制、保存或暂存等输出方式。
   * @param png 渲染完成的 PNG 图片字节。
   * @param draft 可选的序列化编辑草稿。
   * @returns 本次操作是否完成。
   */
  finish: (
      action: "copy" | "save" | "quick" | "extract" | "draft" | "saveAs" | "backup",
      png: Uint8Array,
      draft?: string
  ): Promise<boolean> => {
    return ipcRenderer.invoke("output:finish", action, png, draft);
  }
};

export default output;
