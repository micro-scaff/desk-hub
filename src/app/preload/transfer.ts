import {
  ipcRenderer
} from "electron";

import type {
  IImportPreview,
  TTransferKey
} from "@/shared/contracts/transfer";

/**
 * 提供 Excel 导出和分步导入能力，沿用既有迁移 IPC 通道。
 */
const transfer = {

  /**
   * 选择保存位置并导出应用存档。
   * @returns 是否完成 Excel 导出。
   */
  exportExcel: (): Promise<boolean> => {
    return ipcRenderer.invoke("transfer:export");
  },

  /**
   * 选择迁移文件并预览各类别的数据变化。
   * @returns 导入统计和确认令牌，取消选择时返回 null。
   */
  preview: (): Promise<IImportPreview | null> => {
    return ipcRenderer.invoke("transfer:preview");
  },

  /**
   * 确认并提交本次预览中选定的存档类别。
   * @param token 预览时生成的一次性令牌。
   * @param keys 用户确认导入的类别。
   * @returns 所选数据提交完成的任务。
   */
  apply: (token: string, keys: TTransferKey[]): Promise<void> => {
    return ipcRenderer.invoke("transfer:apply", token, keys);
  },

  /**
   * 取消导入并释放主进程保留的预览数据。
   * @param token 要放弃的预览令牌。
   * @returns {void} 无返回值。
   */
  cancel: (token: string): void => {
    ipcRenderer.send("transfer:cancel", token);
  }
};

export default transfer;
