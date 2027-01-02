/** 绑定仍使用模板制图的物种，独立骨架由注册表单独装配。 */
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import type IPart from "./rig/IPart";
import type TPetDefinition from "../species/TPetDefinition";
import catalog from "../species/catalog";
import type TPetKind from "../types/TPetKind";
import type TTemplateSkeleton from "./TTemplateSkeleton";
import companionParts from "./companion/parts";
import companionPose from "./companion/pose";
import smallParts from "./small/parts";
import smallPose from "./small/pose";
import parrotParts from "./parrot/parts";
import parrotPose from "./parrot/pose";
import turtleParts from "./turtle/parts";
import turtlePose from "./turtle/pose";
import snakeParts from "./snake/parts";
import snakePose from "./snake/pose";
import canopyParts from "./canopy/parts";
import canopyPose from "./canopy/pose";
import waddleParts from "./waddle/parts";
import waddlePose from "./waddle/pose";
import burrowParts from "./burrow/parts";
import burrowPose from "./burrow/pose";
import forestParts from "./forest/parts";
import forestPose from "./forest/pose";

type TValues = Record<string, number>;

interface IModel {
  pose: (input: IAvatarProps, time: number) => TValues;
  parts: (parameters: TValues) => Record<string, IPart>;
}

/**
 * 将骨架、动作与物种节奏绑定，复用模板的时间缩放规则。
 * @param parts 部件求解器。
 * @param pose 姿态采样器。
 * @returns 为物种绑定模型的工厂。
 */
function family<D extends TPetDefinition>(
    parts: (parameters: TValues, pet: D) => Record<string, IPart>,
    pose: (input: IAvatarProps, time: number, pet: D, ambient: number) => TValues
): (pet: D) => IModel {
  return pet => {
    return {
      parts(parameters) {
        return parts(parameters, pet);
      },
      pose(input, time) {

        // 呼吸与耳尾独立计时，进食、玩耍等动作与道具共用各自的播放速率。
        const ambient = time * pet.motion.tempo;

        const rate = input.pose === "idle" ? pet.motion.tempo : (input.pose === "run" ? 1 : pet.motion.rates?.[input.pose] ?? 1);

        return pose(input, time * rate, pet, ambient);
      }
    };
  };
}

const families: {
  [S in TTemplateSkeleton]: (pet: TPetDefinition<S>) => IModel;
} = {
  burrow: family(burrowParts, burrowPose),
  canopy: family(canopyParts, canopyPose),
  companion: family(companionParts, companionPose),
  forest: family(forestParts, forestPose),
  parrot: family(parrotParts, parrotPose),
  small: family(smallParts, smallPose),
  snake: family(snakeParts, snakePose),
  turtle: family(turtleParts, turtlePose),
  waddle: family(waddleParts, waddlePose)
};

/**
 * 按静态定义选择传统骨架，保持参数与模板类型对应。
 * @param pet 已排除独立骨架的物种。
 * @returns 当前物种的模板模型。
 */
function model<S extends TTemplateSkeleton>(pet: TPetDefinition<S>): IModel {
  return families[pet.skeleton](pet);
}

const models = new Map<string, IModel>();

for (const [
  kind,
  pet
] of Object.entries(catalog)) {
  if (!("atlasStages" in pet)) {
    models.set(kind, model(pet));
  }
}

/**
 * 获取已绑定的模板模型，禁止独立模型回退到其他物种的姿态。
 * @param kind 存档中的宠物标识。
 * @returns 当前物种的模板模型。
 */
export default function template(kind: TPetKind): IModel {
  const resolved = models.get(kind);

  if (!resolved) {
    throw new Error(`独立模型 ${kind} 不使用模板骨架`);
  }

  return resolved;
}
