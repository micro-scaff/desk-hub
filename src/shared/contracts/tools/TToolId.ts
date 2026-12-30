import type toolNames from "./toolNames";

/**
 * 由工具名称表限定的稳定工具标识。
 */
type TToolId = keyof typeof toolNames;

export type { TToolId as default };
