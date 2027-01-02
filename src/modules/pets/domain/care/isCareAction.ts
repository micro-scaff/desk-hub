/** 区分可结算的照顾事件与普通互动。 */
import type {
  TCareAction
} from "../../types";

/**
 * 识别可触发养成奖励和动作的三种照顾操作。
 * @param action 操作名称或角色姿势。
 * @returns 是否为可配置时长的照顾操作。
 */
export default function isCareAction(action: string): action is TCareAction {
  return [
    "feed",
    "play",
    "rest"
  ].includes(action);
}
