/** 在物种独立资源与统一生成的图集之间分派加载请求。 */
import type IAvatarProps from "../contracts/IAvatarProps";
import cat from "../model/cat/runtime/assets";
import type IModelAssets from "./IModelAssets";

type TResolver = (stage: IAvatarProps["stage"]) => IModelAssets;

const models: Partial<Record<IAvatarProps["kind"], TResolver>> = {
  cat
};

const files = import.meta.glob<string>([
  "./*/{atlas.json,texture.png,fallback.webp}",
  "!./cat/*"
], {
  base: "../../../../.cache/pets",
  query: "?url&no-inline",
  import: "default",
  eager: true
});

const manifests = import.meta.glob([
  "./*/atlas.json",
  "!./cat/*"
], {
  base: "../../../../.cache/pets",
  import: "default"
});

/**
 * 图形加速、二维兼容和静态缩略图共用的分层资源入口。
 * @param kind 宠物标识。
 * @param stage 当前成长阶段。
 * @returns 主图集地址、备用纹理与备用清单加载器。
 */
export default function modelAssets(kind: IAvatarProps["kind"], stage: IAvatarProps["stage"]): IModelAssets {
  const resolve = models[kind];

  if (resolve) {
    return resolve(stage);
  }

  const dir = `./${kind}/`;

  const name = `${dir}atlas.json`;

  return {
    atlas: files[name],
    texture: files[`${dir}texture.png`],
    fallback: files[`${dir}fallback.webp`],
    manifest: manifests[name]
  };
}
