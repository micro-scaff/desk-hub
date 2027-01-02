/** 复用应用网格核对模板缩略图和独立分阶段模型的染色。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import createAnimator from "@/modules/pets/animation/createAnimator";
import catalog from "@/modules/pets/species/catalog";
import createRig from "@/modules/pets/model/rig/createRig";
import schema from "@/modules/pets/species/config";
import kinds from "@/modules/pets/species/kinds";
import raster from "@/modules/pets/renderer/canvas2d/mesh/raster";

import petAtlas from "./helpers/petAtlas.mjs";

for (const kind of kinds) {
  const stages = catalog[kind].atlasStages ?? [
    ""
  ];

  for (const [
    stage,
    name
  ] of stages.entries()) {
    test(`${kind} ${name} 缩略图轮廓清晰，四种配色可辨认且切换无残影`, async () => {
      const {
        atlas, texture, fallback, preview
      } = petAtlas(kind, stage);

      const rig = createRig(kind, atlas, stage);

      const side = 128;

      const frame = createAnimator(kind).advance({
        kind,
        pose: "idle",
        scene: "garden",
        stage,
        reduced: true
      }, 0);

      const {
        data, info
      } = await sharp(fallback ?? texture).ensureAlpha().raw().toBuffer({
        resolveWithObject: true
      });

      const draw = raster(rig, {
        width: info.width,
        height: info.height,
        data
      });

      const pixels = new Uint8ClampedArray(side * side * 4);

      /**
       * 使用同一张纹理和同一组顶点重复绘制，暴露换色残留。
       * @param coat 待验证的外观预设。
       * @returns 当前帧的像素副本。
       */
      function snapshot(coat) {
        assert.ok(schema.valid(coat));
        rig.update(frame, coat, false);
        draw(pixels, side);

        return Buffer.from(pixels);
      }

      const initial = snapshot(schema.defaults(kind));

      const reference = await sharp(preview).resize(side).ensureAlpha().raw().toBuffer();

      let difference = 0;

      let foreground = 0;

      for (let i = 3; i < initial.length; i += 4) {
        foreground += initial[i];
        difference += Math.abs(initial[i] - reference[i]);
      }

      // 允许两种采样分辨率在毛发边缘产生少量抗锯齿误差。
      if (fallback) {
        assert.ok(difference / (side * side * 255) < 0.02);
      } else {

        // 独立原画是静态降级，网格保留不同的待机动作。
        assert.ok(foreground > side * side * 255 * .15);
        assert.ok(difference / (side * side * 255) < .35);
      }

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
}
