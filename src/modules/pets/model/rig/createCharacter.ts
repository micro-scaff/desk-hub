/** 让 PixiJS、二维降级和静态缩略图使用同一套角色骨架与动作时钟。 */
import createAnimator from "../../animation/createAnimator";
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import registry from "../registry";
import createRig from "./createRig";

interface ICharacter {
  vertices: Float32Array<ArrayBuffer>;
  indices: Uint16Array<ArrayBuffer>;
  advance: (input: IAvatarProps, delta: number) => boolean;
}

/**
 * 将当前阶段的模型、外观和动画绑定在一个独立的绘制会话中。
 * @param kind 宠物标识。
 * @param stage 当前成长阶段，独立模型据此选择对应的骨架。
 * @param atlas 已加载的图集清单。
 * @returns 可重复使用的顶点、索引和逐帧更新方法。
 */
export default function createCharacter(kind: IAvatarProps["kind"], stage: IAvatarProps["stage"], atlas: unknown): ICharacter {
  const rig = createRig(kind, atlas, stage);

  const motion = createAnimator(kind);

  const inspect = registry(kind)?.inspect;

  return {
    vertices: rig.vertices,
    indices: rig.indices,

    /**
     * 更新当前帧的关节、网格颜色、朝向和地面投影。
     * @param input 当前角色的动作与外观。
     * @param delta 距离上一帧的秒数。
     * @returns 本帧调整图层次序且需要刷新索引时返回真。
     */
    advance(input, delta) {
      return rig.update(motion.advance(input, delta), input.parameters, input.facing === "left", inspect?.(input), input.airborne);
    }
  };
}
