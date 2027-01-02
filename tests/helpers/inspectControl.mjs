/** 单独验证驱动器原生的接触约束。矢量控制图只在测试进程内存中栅格化。 */
import {
  readFileSync
} from "node:fs";

import preset from "@/modules/pets/species/preset";
import registry from "@/modules/pets/model/registry";
import assemble from "@/modules/pets/model/rig/assemble";
import ageLayers from "@/modules/pets/scripts/art/layers/ageLayers";
import atlas from "@/modules/pets/scripts/art/atlas/atlas";

import inspect from "./inspectPet.mjs";

const fixtures = new Map();

/**
 * 重建控制器局部坐标使用的关节截面，避免把控制骨长度误解为分龄毛发的包围盒。
 * @param kind 物种标识。
 * @param age 独立年龄。
 * @returns 独立的控制骨网格和原生碰撞区域，实际显示网格另由正式图集测试覆盖。
 */
export async function guides(kind, age = 1) {
  const key = `${kind}/${age}`;

  const model = registry(kind);

  if (!fixtures.has(key)) {
    const source = readFileSync(`src/modules/pets/model/${kind}/art/layers.svg`, "utf8");

    const {
      default: stages
    } = await import(`../../src/modules/pets/model/${kind}/stages.ts`);

    const artwork = await atlas(ageLayers(source, stages, age), preset(kind));

    fixtures.set(key, artwork);
  }

  const {
    layers, png
  } = fixtures.get(key);

  const manifest = {
    kind,
    stage: age,
    size: 2048,
    layers
  };

  const {
    parts, palette, animator
  } = model;

  return {
    atlas: manifest,
    texture: png,
    rig: assemble(kind, manifest, age, {
      parts,
      palette,
      animator
    })
  };
}

/**
 * 检查专属动作求解器的触点和遮挡顺序，绘制表面测试使用 inspectPet。
 * @param kind 物种标识。
 * @param age 成长阶段。
 * @returns 可逐帧查询单个关节投影的检查器。
 */
export default async function inspectControl(kind, age = 1) {
  return inspect(kind, age, await guides(kind, age));
}
