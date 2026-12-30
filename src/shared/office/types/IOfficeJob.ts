import type IOfficeItem from "./IOfficeItem";
import type IOfficeOptions from "./IOfficeOptions";
import type IDocumentTask from "./IDocumentTask";
import type TOfficeSource from "./TOfficeSource";

/**
 * 文档工作区共享的文件队列、导出参数及可取消任务。
 */
interface IOfficeJob extends IDocumentTask {
  source: TOfficeSource;
  images: boolean;
  items: IOfficeItem[];
  current?: IOfficeItem;
  options: IOfficeOptions;
  select: (index: number) => void;
  reorder: (order: string[]) => void;
  remove: (all?: boolean) => void;
  range: (value: string) => void;
  edit: (values: Partial<IOfficeOptions>) => void;
  add: (files: File[]) => Promise<void>;
  save: () => Promise<void>;
}

export type { IOfficeJob as default };
