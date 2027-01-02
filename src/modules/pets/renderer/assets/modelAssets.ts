/** 按物种和年龄定位图集，主纹理按需解码，清单由兼容渲染器延迟加载。 */
import type IAvatarProps from "../../types/avatar/IAvatarProps";
import catalog from "../../species/catalog";
import type IModelAssets from "./IModelAssets";

const files = import.meta.glob<string>("../../model/*/assets/*/atlas/{atlas.json,texture.webp,fallback.webp}", {
  query: "?url&no-inline",
  import: "default",
  eager: true
});

const manifests = import.meta.glob("../../model/*/assets/*/atlas/atlas.json", {
  import: "default"
});

/**
 * 获取图形加速、二维兼容和静态缩略图共用的分层资源。
 * @param kind 宠物标识。
 * @param stage 当前成长阶段。
 * @returns 主图集地址、备用纹理与备用清单加载器。
 */
export default function modelAssets(kind: IAvatarProps["kind"], stage: IAvatarProps["stage"]): IModelAssets {
  const dir = `../../model/${kind}/assets/${catalog[kind].atlasStages[stage]}/atlas/`;

  const name = `${dir}atlas.json`;

  const texture = files[`${dir}texture.webp`];

  return {
    atlas: files[name],
    texture,
    fallback: files[`${dir}fallback.webp`] ?? texture,
    manifest: manifests[name]
  };
}
