/** 从正式资源目录加载模型或模板图集，供网格和逐层取样测试使用。 */
import {
  readFileSync
} from "node:fs";

import catalog from "@/modules/pets/species/catalog";

/**
 * 查找指定物种和成长阶段的真实图集。
 * @param kind 图鉴物种。
 * @param stage 模型成长阶段，模板图集与阶段无关。
 * @returns 清单、主纹理、可选轻量纹理和静态预览的路径。
 */
export default function petAtlas(kind, stage = 1) {
  const pet = catalog[kind];

  const age = pet.atlasStages?.[stage];

  const root = age ? `src/modules/pets/model/${pet.skeleton}/assets/${age}` : `.cache/pets/${kind}`;

  const folder = age ? `${root}/atlas` : root;

  return {
    atlas: JSON.parse(readFileSync(`${folder}/atlas.json`, "utf8")),
    texture: `${folder}/texture.${age ? "webp" : "png"}`,
    fallback: age ? undefined : `${root}/fallback.webp`,
    preview: age ? `${root}/original/art.webp` : `${root}/preview.png`
  };
}
