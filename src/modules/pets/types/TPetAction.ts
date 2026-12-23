/** 养成页与桌面宠物共用的操作名称。 */
import type TCareAction from "./TCareAction";

type TPetAction = TCareAction | "missedFeed" | "rename" | "toggle" | "quiet" | "active" | "fixed" | "rightClickMove" | "interaction" | "avatar" | "usage" | "retry";

export type { TPetAction as default };
