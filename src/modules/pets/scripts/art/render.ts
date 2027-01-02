/** 用物种自己的图层、年龄、骨架和动作生成可重建的正式纹理与原画。 */
import sharp from "sharp";
import {
  format
} from "prettier";

import {
  mkdir,
  readFile,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";

import type IAvatarProps from "../../types/avatar/IAvatarProps";
import type IModel from "../../model/rig/types/IModel";
import assemble from "../../model/rig/assemble";
import catalog from "../../species/catalog";
import preset from "../../species/preset";
import ageLayers from "./layers/ageLayers";
import paint from "./atlas/paint";
import portrait from "./preview/portrait";
import preview from "./preview/preview";

/**
 * 逐个年龄完成图层排版和网格投影，最后写入该阶段的资源。
 * @param kind 已登记的物种。
 * @param dir 物种的制图目录。
 * @param stages 本物种的分龄特征。
 * @param model 与应用相同的独立模型。
 * @returns 三个阶段的纹理和图集生成完成时兑现。
 */
export default async function render(
    kind: IAvatarProps["kind"],
    dir: string,
    stages: Parameters<typeof ageLayers>[1],
    model: IModel
): Promise<void> {
  const source = await readFile(join(dir, "layers.svg"), "utf8");

  const colors = preset(kind);

  /**
   * 使用实际默认姿态和相同的透明纹理，静态降级无需另外维护一张剪影。
   * @param stage 当前年龄索引。
   * @returns 该年龄的制图与写盘工作。
   */
  async function draw(stage: IAvatarProps["stage"]): Promise<void> {
    const root = join(dir, "..", "assets", catalog[kind].atlasStages[stage]);

    const folder = join(root, "atlas");

    const original = join(root, "original");

    const texture = await paint(dir, stage, original, ageLayers(source, stages, stage), colors);

    const manifest = {
      kind,
      stage,
      size: 2048,
      skin: texture.skin,
      layers: texture.layers
    };

    const rig = assemble(kind, manifest, stage, model);

    const still = model.animator().advance({
      kind,
      pose: "idle",
      stage,
      scene: "garden",
      reduced: true
    }, 0);

    rig.update(still, colors, false);

    const frame = await preview(rig, texture.png);

    const [
      main,
      light,
      art,
      avatar
    ] = await Promise.all([
      sharp(texture.png).webp({
        lossless: true,
        effort: 2
      }).toBuffer(),
      sharp(texture.png).resize(1024).webp({
        lossless: true,
        effort: 2
      }).toBuffer(),
      sharp(frame).webp({
        quality: 96,
        alphaQuality: 100
      }).toBuffer(),
      portrait(frame, texture.skin)
    ]);

    await mkdir(folder, {
      recursive: true
    });
    await mkdir(original, {
      recursive: true
    });
    await Promise.all([
      writeFile(join(folder, "texture.webp"), main),
      writeFile(join(folder, "fallback.webp"), light),
      writeFile(join(original, "art.webp"), art),
      writeFile(join(original, "avatar.webp"), avatar)
    ]);
    await writeFile(join(folder, "atlas.json"), await format(JSON.stringify(manifest), {
      parser: "json",
      printWidth: 120
    }));
  }

  await draw(0);
  await draw(1);
  await draw(2);
}
