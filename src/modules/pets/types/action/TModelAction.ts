/** 庭院动作指令和物种动作采样器的公共类型。 */
import type actions from "../../animation/actions";

/** 用语义稳定的试播指令驱动物种独有的关节轨迹。 */
type TModelAction = typeof actions[number];

export type { TModelAction as default };
