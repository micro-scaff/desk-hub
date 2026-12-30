import type {
  IDocumentTask,
  IOfficeJob
} from "@/shared/office/types";

import type IPdfOptions from "./IPdfOptions";
import type IQueueItem from "./IQueueItem";
import type TPdfInput from "./TPdfInput";

interface IQueue extends IDocumentTask {
  items: IQueueItem[];
  add: (files: File[]) => Promise<void>;
  update: (items: IQueueItem[]) => void;
}

/**
 * 图片转 PDF 独立管理图片队列，PDF 操作共用文档队列并维护各自选页和旋转状态。
 */
type TPdfJob = IQueue & ({
  input: "images";
} | {
  input: Exclude<TPdfInput, "images">;
  documents: IOfficeJob;
  options: IPdfOptions;
  rotate: (id: string, pages: number[], step: number) => void;
  edit: (values: Partial<IPdfOptions>) => void;
});

export type { TPdfJob as default };
