/** 每个绘制会话按物种创建独立的动作控制器。 */
import type TPetKind from "../types/TPetKind";
import registry from "../model/registry";
import actor from "./actor";

/**
 * 独立模型直接使用注册的动作实现，其余物种沿用模板时钟。
 * @param kind 存档中的宠物标识。
 * @returns 只推进当前角色姿态的控制器。
 */
export default function createAnimator(kind: TPetKind): ReturnType<typeof actor> {
  const model = registry(kind);

  return model ? model.animator() : actor();
}
