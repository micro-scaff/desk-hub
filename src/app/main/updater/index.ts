/**
 * 版本检查能力统一出口。
 *
 * 依据项目的 singleExport 约定，实现文件只保留单一导出，
 * 由本 index 统一转出注册函数与共享类型，供主进程和 preload 引用。
 */
export { default } from "./registerUpdater";
export type { IUpdateInfo } from "./IUpdateInfo";
