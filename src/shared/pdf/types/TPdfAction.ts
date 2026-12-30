import type {
  IOfficeTask
} from "@/shared/office/types";

import type IFileResult from "./IFileResult";

/**
 * 返回文件时交给统一保存流程，页面内展示的结果由工具自行处理。
 * @param task 当前任务的取消信号与进度回调。
 * @returns 要保存的文件，或在页面内展示结果时返回空值。
 */
type TPdfAction = (task: IOfficeTask) => Promise<IFileResult | undefined>;

export type { TPdfAction as default };
