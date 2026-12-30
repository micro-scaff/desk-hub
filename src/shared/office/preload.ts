import {
  ipcRenderer
} from "electron";

interface IEngineStatus {
  ready: boolean;
  detail: string;
}

/**
 * 文档转换与保存的预加载接口，转换程序、临时目录和实际输出路径由主进程管理。
 */
const office = {

  /**
   * 查询随应用提供的文档排版引擎是否可用。
   * @returns 引擎就绪状态和检查说明。
   */
  status: (): Promise<IEngineStatus> => {
    return ipcRenderer.invoke("office:status");
  },

  /**
   * 委托主进程将 Word 或 PPT 文档排版为 PDF。
   * @param id 本次转换的唯一编号，用于取消任务。
   * @param name 带原始扩展名的文档名。
   * @param bytes 源文档的二进制内容。
   * @returns 排版生成的 PDF 字节。
   */
  convert: (id: string, name: string, bytes: Uint8Array): Promise<Uint8Array> => {
    return ipcRenderer.invoke("office:convert", id, name, bytes);
  },

  /**
   * 请求主进程中止指定的文档转换。
   * @param id 启动转换时使用的任务编号。
   * @returns {Promise<void>} 主进程处理取消请求后完成。
   */
  cancel: (id: string): Promise<void> => {
    return ipcRenderer.invoke("office:cancel", id);
  },

  /**
   * 打开另存为对话框并写入单份文档转换结果。
   * @param name 建议的导出文件名。
   * @param bytes 待保存的文件内容。
   * @returns 成功写入时为真，用户取消时为假。
   */
  save: (name: string, bytes: Uint8Array): Promise<boolean> => {
    return ipcRenderer.invoke("office:save", name, bytes);
  },

  /**
   * 选择批量导出的目标目录并开启写入会话。
   * @returns 主进程分配的目录令牌，用户取消时返回空值。
   */
  beginFolder: (): Promise<string | null> => {
    return ipcRenderer.invoke("office:begin-folder");
  },

  /**
   * 通过当前会话将一份结果写入已选目录。
   * @param token 选择导出目录时取得的令牌。
   * @param name 带扩展名的导出文件名。
   * @param bytes 本次写入的文件内容。
   * @returns {Promise<void>} 写入完成后结束，令牌失效或写入失败时拒绝。
   */
  write: (token: string, name: string, bytes: Uint8Array): Promise<void> => {
    return ipcRenderer.invoke("office:write", token, name, bytes);
  },

  /**
   * 结束批量导出并通知主进程释放目录令牌。
   * @param token 本批次的目录令牌。
   * @param success 是否已成功写完全部结果，供主进程判断是否发送完成通知。
   * @returns {Promise<void>} 主进程结束该批次后完成。
   */
  endFolder: (token: string, success?: boolean): Promise<void> => {
    return ipcRenderer.invoke("office:end-folder", token, success);
  }
};

export default office;
