/** 按物种注册表为当前年龄装配角色骨架。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import registry from "../registry";
import assemble from "./assemble";

/**
 * 通过同一注册入口决定部件、染色及图集阶段，独立模型不会回退到模板骨架。
 * @param kind 当前物种。
 * @param atlas 随应用打包的图集清单。
 * @param stage 独立模型的成长阶段，未指定时默认成长期。
 * @returns 已绑定图集且能重复更新的角色网格。
 */
export default function createRig(kind: IAvatarProps["kind"], atlas: unknown, stage: IAvatarProps["stage"] = 1): ReturnType<typeof assemble> {
  return assemble(kind, atlas, stage, registry(kind));
}
