/** 统一模型、缩略图缓存和外观编辑器的图集阶段。 */
import catalog from "../../species/catalog";
import type IAvatarProps from "../../types/avatar/IAvatarProps";

/**
 * 每个成长阶段使用独立的图集和坐标。
 * @param kind 宠物标识。
 * @param stage 当前成长或临时预览阶段。
 * @returns 实际需要加载的图集序号。
 */
export default function modelStage(kind: IAvatarProps["kind"], stage: IAvatarProps["stage"]): IAvatarProps["stage"] {
  return stage >= 0 && stage < catalog[kind].atlasStages.length ? stage : 0;
}
