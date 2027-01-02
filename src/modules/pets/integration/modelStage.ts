/** 统一模型、缩略图缓存和外观编辑器的图集阶段。 */
import catalog from "../species/catalog";
import type IAvatarProps from "../contracts/IAvatarProps";

/**
 * 分阶段模型切换图集，只有一套图集的模型可原地更新身形。
 * @param kind 宠物标识。
 * @param stage 当前成长或临时预览阶段。
 * @returns 实际需要加载的图集序号。
 */
export default function modelStage(kind: IAvatarProps["kind"], stage: IAvatarProps["stage"]): IAvatarProps["stage"] {
  return "atlasStages" in catalog[kind] ? stage : 0;
}
