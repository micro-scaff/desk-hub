import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import type IPart from "./rig/IPart";
import type TPetDefinition from "../species/TPetDefinition";
import catalog from "../species/catalog";
import type TPetKind from "../types/TPetKind";
import type TSkeleton from "./TSkeleton";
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
  [S in TSkeleton]: (pet: TPetDefinition<S>) => IModel;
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

function model<S extends TSkeleton>(pet: TPetDefinition<S>): IModel {
  return families[pet.skeleton](pet);
}

/**
 * 为每只宠物绑定一次骨架、造型和动作模板，供实时绘制与离线制图复用。
 */
const models = Object.fromEntries(Object.entries(catalog).map(([
  kind,
  pet
]) => {
  return [
    kind,
    model(pet)
  ];
})) as Record<TPetKind, IModel>;

export default models;
