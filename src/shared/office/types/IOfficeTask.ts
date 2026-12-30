/**
 * 文档导入、转换和导出共用的取消信号与进度回调。
 */
interface IOfficeTask {
  signal: AbortSignal;

  /**
   * 报告当前文档操作的处理进度。
   * @param message 工作区显示的进度文字，空字符串表示清除提示。
   * @returns {void} 更新当前任务的进度提示。
   */
  progress: (message: string) => void;
}

export type { IOfficeTask as default };
