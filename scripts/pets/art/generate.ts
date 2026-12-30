import sharp from "sharp";
import {
  format
} from "prettier";

import {
  mkdirSync,
  writeFileSync
} from "node:fs";
import {
  join
} from "node:path";

import portrait from "@/modules/pets/species/portrait";
import kinds from "@/shared/avatar/kinds";
import actor from "@/modules/pets/pixi/motion/actor";
import createRig from "@/modules/pets/pixi/rig/createRig";
import preset from "@/shared/avatar/config/preset";
import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import atlas from "./atlas.ts";
import illustrate from "./illustrate.ts";
import preview from "./preview.ts";
import type {
  IArt,
  ILayer
} from "./types.ts";

const assets = "src/modules/pets/assets";

/**
 * 按遮挡顺序组合原画，再使用应用的网格生成静态预览。
 * @param kind 需要生成离线资源的宠物物种。
 * @returns 在纹理、清单和静态图全部写入后完成。
 */
async function generate(kind: IAvatarProps["kind"]): Promise<void> {
  const folder = join(assets, kind);

  const layers: ILayer[] = [];

  const rig: IArt = {
    dog: kind === "dog",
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

  const batch = createRig(kind, manifest);

  const still = actor().advance({
    kind,
    pose: "idle",
    stage: 0,
    scene: "desktop",
    reduced: true
  }, 0);

  batch.update(still, colors, false);
  mkdirSync(folder, {
    recursive: true
  });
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
  } = portrait[kind];

  await sharp(png).extract({
    left: (x - width / 2) * 3,
    top: (y - width / 2) * 3,
    width: width * 3,
    height: width * 3
  }).resize(256).png().toFile(join(folder, "avatar.png"));
}

const requested = process.argv.slice(2);

for (const id of requested) {
  if (kinds.every(kind => {
    return kind !== id;
  })) {
    throw new Error(`未知宠物 ${id}，可选物种为 ${kinds.join("、")}`);
  }
}

// 串行生成，避免同时持有多份大尺寸图集。
for (const kind of kinds) {
  if (requested.length === 0 || requested.includes(kind)) {
    // eslint-disable-next-line no-await-in-loop -- 逐个释放图集及预览缓冲区。
    await generate(kind);
  }
}
