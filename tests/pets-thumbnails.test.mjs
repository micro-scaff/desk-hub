import sharp from "sharp";

import assert from "node:assert/strict";
import {
  readFileSync
} from "node:fs";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";
import createRig from "@/modules/pets/model/rig/createRig";
import schema from "@/modules/pets/species/config";
import kinds from "@/modules/pets/species/kinds";
import raster from "@/shared/avatar2d/mesh/raster";

for (const kind of kinds) {
  test(`${kind} 轻量图集与全身预览轮廓吻合，四种配色可辨认且切换无残影`, async () => {
    const folder = `.cache/pets/${kind}`;

    const manifest = JSON.parse(readFileSync(`${folder}/atlas.json`, "utf8"));

    const rig = createRig(kind, manifest);

    const side = 128;

    const frame = actor().advance({
      kind,
      pose: "idle",
      scene: "garden",
      stage: 0,
      reduced: true
    }, 0);

    const {
      data, info
    } = await sharp(`${folder}/fallback.webp`).ensureAlpha().raw().toBuffer({
      resolveWithObject: true
    });

    const draw = raster(rig, {
      width: info.width,
      height: info.height,
      data
    });

    const pixels = new Uint8ClampedArray(side * side * 4);

    function snapshot(coat) {
      assert.ok(schema.valid(coat));
      rig.update(frame, coat, false);
      draw(pixels, side);

      return Buffer.from(pixels);
    }

    const initial = snapshot(schema.defaults(kind));

    const reference = await sharp(`${folder}/preview.png`).resize(side).ensureAlpha().raw().toBuffer();

    let difference = 0;

    for (let i = 3; i < initial.length; i += 4) {
      difference += Math.abs(initial[i] - reference[i]);
    }

    // 允许两种采样分辨率在毛发边缘产生少量抗锯齿误差。
    assert.ok(difference / (side * side * 255) < 0.02);

    const results = [];

    for (let i = 0; i < 4; i++) {
      const variant = snapshot(schema.defaults(kind, i));

      for (const previous of results) {
        let changed = 0;

        for (let j = 0; j < variant.length; j += 4) {
          if (variant[j + 3] > 128 && Math.abs(variant[j + 1] - previous[j + 1]) > 12) {
            changed++;
          }
        }

        assert.ok(changed > 100, `配色 ${i} 和现有预设没有明显差异`);
      }

      results.push(variant);
    }

    assert.deepEqual(snapshot(schema.defaults(kind)), initial);
  });
}
