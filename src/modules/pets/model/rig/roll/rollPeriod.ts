/** 让庭院试播和外部验收工具可以按完整周期定位翻滚。 */
import type IAvatarProps from "../../../types/avatar/IAvatarProps";
import registry from "../../registry";

/**
 * 查找分龄翻滚时长。
 * @param kind 已注册的物种。
 * @param stage 当前成长阶段。
 * @returns 正常速度下滚动一周的秒数，未使用多视角的独立角色返回零。
 */
export default function rollPeriod(kind: IAvatarProps["kind"], stage: IAvatarProps["stage"]): number {
  return registry(kind).roll?.times[stage] ?? 0;
}
