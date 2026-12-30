import {
  ipcRenderer
} from "electron";

import type {
  IRenameBatch,
  IRenamePreview,
  IRenameRule
} from "./types";

/**
 * 批量重命名的预加载接口，仅允许对系统选择器授权的批次执行操作。
 */
export const rename = {

  /**
   * 打开系统文件选择器并建立新的重命名批次。
   * @returns 待核对的批次信息，取消选择时返回 undefined。
   */
  pick: (): Promise<IRenameBatch | undefined> => {
    return ipcRenderer.invoke("rename:pick");
  },

  /**
   * 按当前规则预览目标名称及冲突。
   * @param id 文件选择批次编号。
   * @param rule 当前命名规则，撤销时传入 undo。
   * @param reviewing 是否正在核对并申请一次性提交凭据。
   * @returns 逐项预览结果以及核对通过时的提交凭据。
   */
  preview: (id: string, rule: IRenameRule | "undo", reviewing: boolean): Promise<IRenamePreview> => {
    return ipcRenderer.invoke("rename:preview", id, rule, reviewing);
  },

  /**
   * 取消当前核对，使已经生成和仍在计算的提交凭据失效。
   * @param id 要取消核对的批次编号。
   * @returns {void} 无返回值。
   */
  discard: (id: string): void => {
    ipcRenderer.send("rename:discard", id);
  },

  /**
   * 请求应用已核对的名称或恢复原名。
   * @param id 当前批次编号。
   * @param ticket 最近一次核对通过后生成的提交凭据。
   * @returns 操作后的新批次信息，窗口已销毁时返回 undefined。
   */
  commit: (id: string, ticket: string): Promise<IRenameBatch | undefined> => {
    return ipcRenderer.invoke("rename:commit", id, ticket);
  }
};
