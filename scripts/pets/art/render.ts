/** 通过公共组装器合成模板图集和应用使用的静态缩略图。 */
import sharp from "sharp";
import {
  format
} from "prettier";

import {
  writeFileSync
} from "node:fs";
import {
  join
} from "node:path";

import catalog from "@/modules/pets/species/catalog";
import actor from "@/modules/pets/animation/actor";
import assemble from "@/modules/pets/model/rig/assemble";
import preset from "@/modules/pets/species/preset";
import type IAvatarProps from "@/modules/pets/contracts/IAvatarProps";

import atlas from "./atlas.ts";
import illustrate from "./illustrate.ts";
import preview from "./preview.ts";
import type {
  IArt,
  ILayer
} from "./types.ts";

/**
 * 按遮挡顺序组合原画，再使用应用的网格生成静态预览。
 * @param kind 需要生成离线资源的宠物物种。
 * @param folder 临时输出目录。
 * @returns 在纹理、清单和静态图全部写入后完成。
 */
export default async function render(kind: IAvatarProps["kind"], folder: string): Promise<void> {
  const layers: ILayer[] = [];

  const rig: IArt = {
    add(id, box, svg) {
      layers.push({
        id,
        box,
        svg
      });
    }
  };

  illustrate(kind, rig);
  const colors = preset(kind);

  const texture = await atlas(layers, colors);

  const manifest = {
    kind,
    size: 2048,
    layers: texture.layers
  };

  const batch = assemble(kind, manifest, 0);

  const still = actor().advance({
    kind,
    pose: "idle",
    stage: 0,
    scene: "desktop",
    reduced: true
  }, 0);

  batch.update(still, colors, false);
  writeFileSync(join(folder, "texture.png"), texture.png);
  writeFileSync(join(folder, "atlas.json"), await format(JSON.stringify(manifest), {
    parser: "json",
    printWidth: 120
  }));

  // 为无显卡加速的设备单独打包低分辨率图集，主纹理解码失败时仍可动画。
  await sharp(texture.png).resize(1024).webp({
    lossless: true
  }).toFile(join(folder, "fallback.webp"));

  const png = await preview(batch, texture.png);

  writeFileSync(join(folder, "preview.png"), png);
  const {
    x, y, width
  } = catalog[kind].portrait;

  await sharp(png).extract({
    left: (x - width / 2) * 3,
    top: (y - width / 2) * 3,
    width: width * 3,
    height: width * 3
  }).resize(256).png().toFile(join(folder, "avatar.png"));
}
