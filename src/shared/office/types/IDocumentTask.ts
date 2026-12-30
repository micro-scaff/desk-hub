import type IOfficeTask from "./IOfficeTask";

/**
 * 文档工作区共用的任务状态和取消接口。
 */
interface IDocumentTask {
  busy: boolean;
  error: string;
  progress: string;
  perform: (work: (task: IOfficeTask) => Promise<void>) => Promise<void>;
  reset: () => void;
  setError: (error: string) => void;
  cancel: () => void;
}

export type { IDocumentTask as default };
