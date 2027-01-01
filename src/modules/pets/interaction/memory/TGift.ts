/**
 * 由物种礼物清单推导可收藏的物品标识。
 */
import type gifts from "./gifts";

/**
 * 所有已知礼物的唯一标识。
 */
type TGift = typeof gifts[keyof typeof gifts][number];

export type { TGift as default };
