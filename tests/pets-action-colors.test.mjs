/** 按实际动作检查换色、闭眼遮挡与连续更新纹理的二维渲染。 */
import assert from "node:assert/strict";
import test from "node:test";

import actions from "@/modules/pets/animation/actions";
import createAnimator from "@/modules/pets/animation/createAnimator";
import poster from "@/modules/pets/animation/poster";
import actionColors from "@/modules/pets/model/appearance/actionColors";
import createRig from "@/modules/pets/model/rig/createRig";
import kinds from "@/modules/pets/species/kinds";
import preset from "@/modules/pets/species/preset";
import raster from "@/modules/pets/renderer/canvas2d/mesh/raster";

import petAtlas from "./helpers/petAtlas.mjs";

/**
 * 在每个翻滚视角及行走、奔跑、睡眠原画上验证局部着色范围。
 * @param layer 带归一化标记的独立表面。
 * @param base 该物种的默认配色。
 * @param label 当前测试对象。
 * @returns {void} 无返回值。
 */
function zones(layer, base, label) {

  /**
   * 单独修改一个区域，绕过其他材质的干扰。
   * @param changes 待验证的外观参数。
   * @returns 生效的局部颜色缓冲。
   */
  const draw = changes => {
    return actionColors({
      ...base,
      ...changes
    }, base, layer, 62, 62, Float32Array.of(1, 1, 1));
  };

  const ink = "#6854fa";

  const spots = {
    ink,
    pattern: "spots",
    intensity: 85
  };

  const eyes = draw({
    eyes: "#26bcf0"
  });

  const marked = layer.material.eyes;

  if (marked.length > 0) {
    for (const [
      u,
      v
    ] of marked) {
      const i = 3 * (Math.round(u * 62) + 63 * Math.round(v * 62));

      assert.notEqual(eyes[i], eyes[i + 2], label);
    }

    assert.equal(eyes[0], 1, label);
  } else {
    assert.equal(eyes, undefined, label);
  }

  assert.equal(draw({
    ...spots,
    intensity: 0
  }), undefined, label);
  const painted = draw(spots);

  assert.ok(painted.some(value => {
    return value !== 1;
  }), label);
  assert.notDeepEqual(painted, draw({
    ...spots,
    pattern: "stripes"
  }), label);
  assert.notDeepEqual(painted, draw({
    ...spots,
    seed: base.seed + 1
  }), label);
}

/**
 * 比较可见顶点，忽略被眼睑或其他姿态遮住的颜色。
 * @param data 改色缓冲。
 * @param before 默认缓冲。
 * @returns 可见区域的乘色是否变化。
 */
function recolored(data, before) {
  for (let i = 0; i < data.length; i += 8) {
    if (data[i + 7] > 0 && (data[i + 4] !== before[i + 4] || data[i + 6] !== before[i + 6])) {
      return true;
    }
  }

  return false;
}

/**
 * 检查每个姿态的可见色层，验证同一角色在动作中即时改色与还原。
 * @param kind 物种。
 * @param stage 年龄序号。
 * @returns {void} 无返回值。
 */
function samples(kind, stage) {
  const {
    atlas
  } = petAtlas(kind, stage);

  const base = preset(kind);

  const rig = createRig(kind, atlas, stage);

  for (const layer of atlas.layers) {
    if (layer.action) {
      for (const part of [
        layer,
        ...layer.views ?? []
      ]) {
        zones(part, base, `${kind}/${stage}/${layer.id}`);
      }
    }
  }

  const eye = {
    ...base,
    eyes: "#16a7bf"
  };

  const spots = {
    ...base,
    ink: "#7942ac",
    pattern: "spots",
    intensity: 90
  };

  for (const action of actions) {
    const input = {
      kind,
      stage,
      action,
      pose: "idle",
      scene: "garden"
    };

    const {
      advance
    } = createAnimator(kind);

    advance(input, 0);
    const frame = advance(input, poster[action]);

    const label = `${kind}/${stage}/${action}`;

    const data = rig.vertices;

    rig.update(frame, base, false);
    const before = new Float32Array(data);

    const beforeVisible = rig.ranges.some(({
      id, offset
    }) => {
      return id.startsWith("Eyes_Iris") && data[8 * offset + 7] > .95;
    });

    rig.update(frame, eye, false);
    const changed = recolored(data, before);

    if (beforeVisible || [
      1,
      2,
      3
    ].includes(frame.ParamActionArt) || (kind === "parrot" && action === "pretend")) {
      assert.ok(changed, label);
    }

    if (action === "sleep") {
      assert.equal(changed, false, label);
    }

    rig.update(frame, spots, false);
    const visible = rig.ranges.some(({
      id, offset, count
    }) => {
      const start = offset * 8;

      if (id.startsWith("Ink_")) {
        return data[start + 7] > 0 && data[start + 7] !== before[start + 7];
      }

      if (id.startsWith("Base_Action") && data[start + 7] > 0) {
        for (let i = start + 4; i < start + count * 8; i += 8) {
          if (data[i] !== before[i]) {
            return true;
          }
        }
      }

      return false;
    });

    assert.ok(visible, label);
  }
}

for (const kind of kinds) {
  if (kind !== "cat") {
    test(`${kind} 三龄全动作保留眼色、局部花纹和遮挡`, () => {
      for (const stage of [
        0,
        1,
        2
      ]) {
        samples(kind, stage);
      }
    });
  }
}

test("同一个二维渲染器使用最新纹理坐标，颜色在三角形内部连续变化", () => {
  const mesh = {
    vertices: Float32Array.of(0, 0, .25, .5, 1, 1, 1, 1, 256, 0, .25, .5, 0, 1, 1, 1, 0, 256, .25, .5, 1, 1, 1, 1),
    indices: Uint16Array.of(0, 1, 2)
  };

  const paint = raster(mesh, {
    width: 2,
    height: 1,
    data: Uint8Array.of(255, 0, 0, 255, 0, 255, 0, 255)
  });

  const pixels = new Uint8ClampedArray(256);

  paint(pixels, 8);
  assert.ok(pixels[0] > pixels[8] && pixels[8] > pixels[16] && pixels[16] > 0);

  for (let j = 2; j < mesh.vertices.length; j += 8) {
    mesh.vertices[j] = .75;
  }

  paint(pixels, 8);
  assert.equal(pixels[8], 0);
  assert.equal(pixels[9], 255);
});
