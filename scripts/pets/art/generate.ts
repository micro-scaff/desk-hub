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

import actor from "@/modules/pets/pixi/motion/actor";
import createRig from "@/modules/pets/pixi/rig/createRig";
import preset from "@/shared/avatar/config/preset";
import type IAvatarProps from "@/shared/avatar/IAvatarProps";

import atlas from "./atlas.ts";
import body from "./body.ts";
import face from "./face.ts";
import head from "./head.ts";
import preview from "./preview.ts";
import toys from "./toys.ts";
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
  const folder = join(assets, "pixi", kind);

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

  body(rig);
  head(rig);
  face(rig);
  toys(rig);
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
  writeFileSync(join(assets, "2D", `${kind}.png`), await preview(batch, texture.png));
}

await generate("cat");
await generate("dog");
