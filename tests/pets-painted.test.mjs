/** 直接用正式图集对照原画的像素、眼睑和分龄动作，覆盖四肢接触测试之外的外观。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import {
  readFileSync
} from "node:fs";
import test from "node:test";

import actions from "@/modules/pets/animation/actions";
import createAnimator from "@/modules/pets/animation/createAnimator";
import assemble from "@/modules/pets/model/rig/assemble";
import createRig from "@/modules/pets/model/rig/createRig";
import registry from "@/modules/pets/model/registry";
import catalog from "@/modules/pets/species/catalog";
import kinds from "@/modules/pets/species/kinds";
import raster from "@/modules/pets/renderer/canvas2d/mesh/raster";

import petAtlas from "./helpers/petAtlas.mjs";

const size = 96;

/**
 * 按离线制图时的比例逆推坐标，比较未施加动作时的组装像素和透明原画。
 * @param kind 物种。
 * @param stage 年龄。
 * @param atlas 对应的清单。
 * @param texture 真实像素。
 * @returns 校验结束后兑现。
 */
async function compare(kind, stage, atlas, texture) {
  const side = 256;

  const root = `src/modules/pets/model/${kind}`;

  const name = catalog[kind].atlasStages[stage];

  const source = `${root}/assets/${name}/original/source.png`;

  const plan = JSON.parse(readFileSync(`${root}/art/landmarks.json`, "utf8"))[stage];

  const {
    body, scale
  } = atlas.skin;

  const x0 = body[0] - scale * plan.body[0];

  const y0 = body[1] - scale * plan.body[1];

  const width = Math.round(400 * scale);

  const ref = await sharp(source).resize(width).ensureAlpha().raw().toBuffer();

  // 剥离待机时的呼吸、栖息和摆尾位移，只对照绑定姿态。
  const rig = assemble(kind, atlas, stage, {
    ...registry(kind),
    illustrate: () => {
      return {
        body: [],
        head: []
      };
    }
  });

  const pixels = new Uint8ClampedArray(side * side * 4);

  rig.update({}, undefined, false);
  raster(rig, texture)(pixels, side);

  let match = 0;

  let covered = 0;

  let error = 0;

  for (let i = 0; i < side * side; i++) {
    const x = Math.floor((i % side + .5 - x0) * width / (400 * scale));

    const y = Math.floor((Math.floor(i / side) + .5 - y0) * width / (400 * scale));

    const n = (x + width * y) * 4;

    const visible = x >= 0 && x < width && y >= 0 && y < width && ref[n + 3] > 128;

    const drawn = pixels[4 * i + 3] > 128;

    covered += Number(visible || drawn);

    if (visible && drawn) {
      match++;

      for (let j = 0; j < 3; j++) {
        error += Math.abs(pixels[4 * i + j] - ref[n + j]);
      }
    }
  }

  assert.ok(match / covered > .9, `${name} 轮廓重合率 ${match / covered}`);
  assert.ok(error / match / 3 < 15, `${name} 平均色差 ${error / match / 3}`);
}

/**
 * 检查真实表情层的互斥关系，蛇没有活动眼睑，应保留眼球。
 * @param rig 正式图集的骨架。
 * @param atlas 每一只眼睛的年龄坐标。
 * @returns {void} 无返回值。
 */
function blink(rig, atlas) {
  for (const open of [
    0,
    1
  ]) {
    const expected = atlas.kind === "snake" ? 1 : open;

    rig.update({
      ParamEyeLOpen: open,
      ParamEyeROpen: open
    }, undefined, false, state => {
      for (const index of atlas.skin.eyes.keys()) {
        const side = index === 0 ? "L" : "R";

        assert.equal(state[`Eyes_Iris${side}`].alpha, expected);
        assert.equal(state[`Closed${side}`].alpha, 1 - expected);
      }
    });
  }
}

/**
 * 检查角色和道具的透明画布边缘。
 * @param pixels 正式图集的合成像素。
 * @param stage 年龄。
 * @param action 当前动作。
 * @returns {void} 无返回值。
 */
function bounds(pixels, stage, action) {
  let visible = 0;

  for (let i = 0; i < size * size; i++) {
    if (pixels[4 * i + 3] <= 80) {
      continue;
    }

    const x = i % size;

    assert.ok(i >= size && i < size * (size - 1) && x > 0 && x < size - 1, `${stage} ${action} 触边`);
    visible++;
  }

  assert.ok(visible > size * size * .1, `${stage} ${action} 缺失`);
}

for (const kind of kinds) {
  if (kind === "cat") {
    continue;
  }

  test(`${kind} 三龄组装与原画一致，表情分层互斥，全部动作可见且留有边距`, async () => {
    const layouts = new Set();

    await Promise.all([
      0,
      1,
      2
    ].map(async stage => {
      const {
        atlas, fallback
      } = petAtlas(kind, stage);

      const {
        info, data
      } = await sharp(fallback).ensureAlpha().raw().toBuffer({
        resolveWithObject: true
      });

      const texture = {
        data,
        width: info.width,
        height: info.height
      };

      const missingLid = structuredClone(atlas);

      missingLid.layers = atlas.layers.filter(part => {
        return part.lid !== 0;
      });
      assert.throws(() => {
        createRig(kind, missingLid, stage);
      }, /眼睑/u);

      const corrupt = structuredClone(atlas);

      corrupt.skin.head[0] = NaN;
      assert.throws(() => {
        createRig(kind, corrupt, stage);
      }, /关节坐标/u);
      layouts.add(JSON.stringify(atlas.skin));
      await compare(kind, stage, atlas, texture);

      const rig = createRig(kind, atlas, stage);

      blink(rig, atlas);

      const pixels = new Uint8ClampedArray(size * size * 4);

      const draw = raster(rig, texture);

      for (const action of actions) {
        const frame = createAnimator(kind).advance({
          kind,
          stage,
          scene: "garden",
          reduced: true,
          pose: "idle",
          action
        }, 0);

        rig.update(frame, undefined, false);
        draw(pixels, size);

        bounds(pixels, stage, action);
      }
    }));

    assert.equal(layouts.size, 3);
  });
}
