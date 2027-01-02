/** 只从预加载入口推导桥接类型，渲染进程无需导入 Electron。 */
import type {
  pets
} from "../../preload";

/** 当前窗口可调用的宠物操作及事件订阅接口。 */
type TPetBridge = typeof pets;

export type { TPetBridge as default };
