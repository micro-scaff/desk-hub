import type IRunContext from "./IRunContext";
import type IFileResult from "./IFileResult";

/** 返回文件时交给统一保存流程，页面内展示的结果由工具自行处理。 */
type TPdfAction = (task: IRunContext) => Promise<IFileResult | undefined>;

export type { TPdfAction as default };
