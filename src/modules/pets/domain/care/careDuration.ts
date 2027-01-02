/** 按互动类型确定照顾动作持续时间。 */
import isCareAction from "./isCareAction";
import petRules from "../../config/petRules";

/**
 * 读取照顾展示时长，轻抚等短暂互动沿用两秒反馈。
 * @param pose 角色动作。
 * @returns 展示毫秒数。
 */
export default function careDuration(pose: string): number {
  return isCareAction(pose)
    ? petRules.actions[pose].durationSeconds * 1000 : 2000;
}
