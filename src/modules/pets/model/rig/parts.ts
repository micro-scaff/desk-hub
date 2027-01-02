/** 从同一注册入口检查真实物种网格和相对落点。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import registry from "../registry";
import type IPart from "./types/IPart";

/**
 * 对已经含有成长权重的采样帧装配网格。
 * @param kind 物种标识。
 * @param motion 当前动作。
 * @param coat 花纹和外观参数。
 * @returns 按图层名称索引的骨架。
 */
export default function parts(kind: IAvatarProps["kind"], motion: Record<string, number>, coat: Record<string, number>): Record<string, IPart> {
  const age = motion.ParamGrow === 1 ? 2 : (motion.ParamGrow === 0 ? 0 : 1);

  return registry(kind).parts({
    ...motion,
    ...coat
  }, age);
}
