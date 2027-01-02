/** 从图鉴推导存档及消息通道使用的物种标识。 */
import type catalog from "../../species/catalog";

/**
 * 由统一目录推导宠物 ID，改名和调整动作模板不会改变存档键。
 */
type TPetKind = keyof typeof catalog;

export type { TPetKind as default };
