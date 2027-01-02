/** 用于依次采样多个物种的会话，切换物种时丢弃上一套骨架的状态。 */
import type IAvatarProps from "../types/avatar/IAvatarProps";
import createAnimator from "./createAnimator";

/**
 * 按本帧的物种标识分发给独立的时钟。
 * @returns 可按输入切换物种的采样器。
 */
export default function actor(): ReturnType<typeof createAnimator> {
  let last: IAvatarProps["kind"] | undefined;

  let active: ReturnType<typeof createAnimator> | undefined;

  return {

    /**
     * 采样一次真实角色的动画。
     * @param input 当前宠物与养成场景。
     * @param delta 距上一帧的秒数。
     * @returns 本帧数值关节。
     */
    advance(input, delta) {
      if (!active || input.kind !== last) {
        last = input.kind;
        active = createAnimator(input.kind);
      }

      return active.advance(input, delta);
    }
  };
}
