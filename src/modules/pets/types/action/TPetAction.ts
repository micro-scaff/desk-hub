/**
 * 养成页与桌面宠物共用的操作名称。
 */
import type TCareAction from "./TCareAction";

/**
 * 养成页和主进程共用的操作及通知类型。
 */
type TPetAction = TCareAction | "adopt" | "missedFeed" | "rename" | "toggle" | "quiet" | "active" | "fixed" | "rightClickMove" | "interaction" | "avatar" | "usage" | "retry" | "memory" | "frequency";

export type { TPetAction as default };
