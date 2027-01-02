/** 读取奶糖的分阶段图集，二维降级和加速绘制使用相同的透明纹理。 */
import type IAvatarProps from "../../../contracts/IAvatarProps";
import type IModelAssets from "../../../integration/IModelAssets";
import cat from "../definition";

const files = import.meta.glob<string>("../assets/*/atlas/{atlas.json,texture.webp}", {
  query: "?url&no-inline",
  import: "default",
  eager: true
});

const manifests = import.meta.glob("../assets/*/atlas/atlas.json", {
  import: "default"
});

/**
 * 将成长阶段映射到对应的原画目录，避免跨阶段复用网格。
 * @param stage 当前展示的成长阶段。
 * @returns 纹理和两种加载方式对应的图集清单。
 */
export default function assets(stage: IAvatarProps["stage"]): IModelAssets {
  const dir = `../assets/${cat.atlasStages[stage]}/atlas/`;

  const name = `${dir}atlas.json`;

  const texture = files[`${dir}texture.webp`];

  return {
    atlas: files[name],
    texture,
    fallback: texture,
    manifest: manifests[name]
  };
}
