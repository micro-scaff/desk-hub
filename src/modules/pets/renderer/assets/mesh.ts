/** 为二维兼容绘制与静态缩略图提供指定阶段的模型。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type createCharacter from "../../model/rig/createCharacter";
import modelAssets from "./modelAssets";

type TMesh = ReturnType<typeof createCharacter> & { texture: string };

/**
 * 向兼容渲染和头像提供相同的离线网格，不创建 PixiJS 会话。
 * @param kind 物种标识。
 * @param stage 成长阶段。
 * @returns 备用图集、网格缓冲区和独立动作时钟。
 */
export default async function mesh(kind: IAvatarProps["kind"], stage: IAvatarProps["stage"]): Promise<TMesh> {
  const {
    manifest, fallback
  } = modelAssets(kind, stage);

  if (!manifest || !fallback) {
    throw new Error("缺少宠物备用图集");
  }

  const [
    atlas,
    {
      default: create
    }
  ] = await Promise.all([
    manifest(),
    import("../../model/rig/createCharacter")
  ]);

  return {
    texture: fallback,
    ...create(kind, stage, atlas)
  };
}
