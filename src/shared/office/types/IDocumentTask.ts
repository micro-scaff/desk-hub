import type IOfficeTask from "./IOfficeTask";

/**
 * 文档工作区共用的任务状态和取消接口。
 */
interface IDocumentTask {
  busy: boolean;
  error: string;
  progress: string;

  /**
   * 在工作区空闲时启动一次文档操作，已有任务运行时忽略重复请求。
   * @param work 接收取消信号和进度回调的异步操作。
   * @returns {Promise<void>} 操作结束后完成，失败原因写入工作区错误状态。
   */
  perform: (work: (task: IOfficeTask) => Promise<void>) => Promise<void>;

  /**
   * 清空上次操作留下的错误和进度提示。
   * @returns {void} 保留已导入的文件和处理选项。
   */
  reset: () => void;

  /**
   * 更新工作区显示的错误信息。
   * @param error 面向用户的提示文字，传入空字符串可清除提示。
   * @returns {void} 仅更新错误状态。
   */
  setError: (error: string) => void;

  /**
   * 向当前运行的任务发送取消信号。
   * @returns {void} 没有运行中的任务时无需处理。
   */
  cancel: () => void;
}

export type { IDocumentTask as default };
