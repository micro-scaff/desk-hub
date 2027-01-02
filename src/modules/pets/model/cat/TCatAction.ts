/** 奶糖可单独试播的动作标识。 */
import type actions from "./actions";

/** 与预览和日常调度共用的动作名称。 */
type TCatAction = typeof actions[number];

export type { TCatAction as default };
