/**
 * 文档导入、转换和导出共用的取消信号与进度回调。
 */
interface IOfficeTask {
  signal: AbortSignal;
  progress: (message: string) => void;
}

export type { IOfficeTask as default };
