/** 养成页与桌面宠物共用的操作名称。 */
import type TCareAction from "./TCareAction";

type TPetAction = TCareAction | "rename" | "toggle" | "quiet" | "active";

export type { TPetAction as default };
