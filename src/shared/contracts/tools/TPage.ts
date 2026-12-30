import type TToolId from "./TToolId";

// 设置页始终可以访问，不参与工具开关和排序。
/**
 * 主窗口可以切换到的工具页面或设置页。
 */
type TPage = TToolId | "settings";

export type { TPage as default };
