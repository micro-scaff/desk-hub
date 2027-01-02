/** 仅处理模板骨架的离线分层绘制。 */
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";
import type TTemplateSkeleton from "@/modules/pets/model/TTemplateSkeleton";
import catalog from "@/modules/pets/species/catalog";
import type TPetDefinition from "@/modules/pets/species/TPetDefinition";

import burrow from "./burrow/art.ts";
import canopy from "./canopy/art.ts";
import companion from "./companion/art.ts";
import forest from "./forest/art.ts";
import parrot from "./parrot/art.ts";
import small from "./small/art.ts";
import snake from "./snake/art.ts";
import turtle from "./turtle/art.ts";
import type {
  IArt
} from "./types.ts";
import waddle from "./waddle/art.ts";

const templates: {
  [S in TTemplateSkeleton]: (rig: IArt, pet: TPetDefinition<S>) => void;
} = {
  burrow,
  canopy,
  companion,
  forest,
  parrot,
  small,
  snake,
  turtle,
  waddle
};

/**
 * 按模板类型选择对应绘制器。
 * @param rig 图层收集器。
 * @param pet 已排除独立模型的静态定义。
 * @returns {void} 无返回值。
 */
function draw<S extends TTemplateSkeleton>(rig: IArt, pet: TPetDefinition<S>): void {
  templates[pet.skeleton](rig, pet);
}

/**
 * 按宠物定义选择骨架，再由模板按遮挡顺序绘制造型、食物和玩具。
 * @param kind 要生成的宠物标识。
 * @param rig 图层收集器。
 * @returns {void} 无返回值。
 */
export default function illustrate(kind: IAvatarProps["kind"], rig: IArt): void {
  const pet = catalog[kind];

  if ("atlasStages" in pet) {
    throw new Error(`独立模型 ${kind} 需调用自身的制图入口`);
  }

  draw(rig, pet);
}
