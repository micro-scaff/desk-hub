/** 借助实际图集的透明度检查角色各部件的几何连接。 */
import sharp from "sharp";

import assert from "node:assert/strict";

import createAnimator from "@/modules/pets/animation/createAnimator";
import createRig from "@/modules/pets/model/rig/createRig";
import schema from "@/modules/pets/species/config";
import raster from "@/modules/pets/renderer/canvas2d/mesh/raster";

import petAtlas from "./petAtlas.mjs";

/**
 * 从实际打包纹理单独投影图层，以透明度判断接触，避免空白边框也算作命中。
 * @param kind 要检查的物种。
 * @param age 需要装配的图集阶段，模板骨架忽略该字段。
 * @param source 可选的控制器测试夹具。默认通过真实分龄图集装配。
 * @returns 控制姿态、图层取样和查询绘制次序的方法。
 */
export default async function inspect(kind, age = 1, source = petAtlas(kind, age)) {
  const {
    atlas: manifest, texture
  } = source;

  const rig = source.rig ?? createRig(kind, manifest, age);

  const coat = schema.defaults(kind);

  const data = await sharp(texture).ensureAlpha().raw().toBuffer();

  const draw = raster(rig, {
    data,
    width: manifest.size,
    height: manifest.size
  });

  const pixels = new Uint8ClampedArray(256 * 256 * 4);

  const layers = new Map(rig.ranges.map(range => {
    return [
      range.id,
      range
    ];
  }));

  const original = new Float32Array(rig.vertices.length);

  return {
    layers,
    transition(stage, from, to, time, delta) {
      const driver = createAnimator(kind);

      const input = {
        kind,
        pose: from,
        stage,
        scene: "garden"
      };

      driver.advance(input, 0);
      driver.advance(input, time);
      rig.update(driver.advance({
        ...input,
        pose: to
      }, delta), coat, false);
    },
    sample(stage, pose, time) {
      const driver = createAnimator(kind);

      const input = {
        kind,
        pose,
        stage,
        scene: "garden"
      };

      driver.advance(input, 0);
      rig.update(driver.advance(input, time), coat, false);
    },
    mask(...names) {
      for (const id of names) {
        assert.ok(layers.has(id), id);
      }

      const source = rig.vertices;

      original.set(source);

      for (const {
        id, offset, count
      } of rig.ranges) {
        if (!names.includes(id)) {
          for (let i = offset; i < offset + count; i++) {
            source[i * 8 + 7] = 0;
          }
        }
      }

      draw(pixels, 256);
      source.set(original);
      const visible = new Set();

      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] >= 96) {
          visible.add((i - 3) / 4);
        }
      }

      return visible;
    }
  };
}
