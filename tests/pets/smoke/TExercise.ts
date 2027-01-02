/** 描述 Electron 采样页与测试主进程共享的检查协议。 */
import type IAvatarProps from "../../../src/modules/pets/types/avatar/IAvatarProps";

type TCheck = "reduced" | "restore" | "timeout" | "slowLoad" | "slowAtlas" | "webgl1" | "initError" | "missingAtlas"
  | "brokenModel" | "noWebGL" | "noCanvas" | "release";

interface ISample {
  frames: number;
  resources: number;
  ready: Partial<Record<IAvatarProps["kind"], number>>;
}

/**
 * 约束测试主进程与页面之间的调用，只有动作采样需要传入姿态和朝向。
 * @param args 检查项，或动作、姿态和朝向。
 * @returns 绘制次数、显卡资源数与各宠物的就绪次数。
 */
type TExercise = (...args: [action: "pose", pose: IAvatarProps["pose"] | "walk" | "roll", facing: "left" | "right"] | [action: TCheck]) => Promise<ISample>;

export type { TExercise as default };
