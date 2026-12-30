import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import type IPart from "../pixi/rig/IPart";
import companionParts from "../pixi/rig/companionParts";
import companionPose from "../pixi/motion/pose";
import smallParts from "./small/parts";
import smallPose from "./small/pose";
import parrotParts from "./parrot/parts";
import parrotPose from "./parrot/pose";
import turtleParts from "./turtle/parts";
import turtlePose from "./turtle/pose";

type TValues = Record<string, number>;

interface IModel {
  pose: (input: IAvatarProps, time: number) => TValues;
  parts: (parameters: TValues) => Record<string, IPart>;
}

function companion(dog: boolean): IModel {
  return {
    pose: companionPose,
    parts: parameters => {
      return companionParts(dog, parameters);
    }
  };
}

function small(kind: Parameters<typeof smallParts>[0]): IModel {
  return {
    pose: smallPose,
    parts: parameters => {
      return smallParts(kind, parameters);
    }
  };
}

/**
 * 物种的关节与动作成对注册。行为参数也供离线制图和降级渲染复用。
 */
const models: Record<IAvatarProps["kind"], IModel> = {
  cat: companion(false),
  dog: companion(true),
  rabbit: small("rabbit"),
  hamster: small("hamster"),
  "guinea-pig": small("guinea-pig"),
  chinchilla: small("chinchilla"),
  parrot: {
    parts: parrotParts,
    pose: parrotPose
  },
  turtle: {
    parts: turtleParts,
    pose: turtlePose
  }
};

export default models;
