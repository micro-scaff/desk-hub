/**
 * 从小游戏白名单推导的喜好记录键。
 */
import type games from "./games";

/**
 * 允许计入喜好的小游戏。
 */
type TGame = typeof games[number];

export type { TGame as default };
