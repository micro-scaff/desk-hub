/** 每个绘制会话按物种创建独立的动作控制器。 */
import type TPetKind from "../types/pet/TPetKind";
import registry from "../model/registry";
import type clock from "./clock";

/**
 * 按图鉴分发到该物种的独立采样器。
 * @param kind 存档中的宠物标识。
 * @returns 只推进当前角色姿态的控制器。
 */
export default function createAnimator(kind: TPetKind): ReturnType<typeof clock> {
  return registry(kind).animator();
}
