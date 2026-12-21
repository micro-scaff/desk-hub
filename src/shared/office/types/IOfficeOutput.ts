import type IOfficeItem from "./IOfficeItem";
import type IOfficeOptions from "./IOfficeOptions";
import type IOfficeTask from "./IOfficeTask";

/** 单个文档可能产生多个文件，输出方只指定后缀，重名处理与写入由公共队列负责。 */
interface IOfficeOutput {
  kind: "pdf" | "images";
  render: (
    item: IOfficeItem,
    pages: number[],
    options: IOfficeOptions,
    task: IOfficeTask,
    emit: (suffix: string, bytes: Uint8Array) => Promise<void>
  ) => Promise<void>;
}

export type { IOfficeOutput as default };
