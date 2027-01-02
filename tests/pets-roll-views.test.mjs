/** 用真实网格覆盖分龄翻滚的完整周期、纹理切换、视线连续性和分镜校验。 */
import assert from "node:assert/strict";
import test from "node:test";

import createAnimator from "@/modules/pets/animation/createAnimator";
import registry from "@/modules/pets/model/registry";
import createRig from "@/modules/pets/model/rig/createRig";
import rollBeat from "@/modules/pets/model/rig/roll/rollBeat";
import rollFrame from "@/modules/pets/model/rig/roll/rollFrame";
import rollPeriod from "@/modules/pets/model/rig/roll/rollPeriod";
import kinds from "@/modules/pets/species/kinds";

import petAtlas from "./helpers/petAtlas.mjs";

/**
 * 在相邻两幅原画交接的瞬间测量头部与重心的位置，避免换图后头部跳到另一侧。
 * @param roll 物种翻滚参数。
 * @param stage 年龄序号。
 * @param views 图集中的视角数组。
 * @param label 物种与阶段。
 * @returns {void} 无返回值。
 */
function checkCuts(roll, stage, views, label) {
  const angles = roll.angles[stage] ?? roll.angles[0];

  for (const [
    index,
    start
  ] of angles.entries()) {
    const end = angles[index + 1] ?? 360;

    assert.ok(end > start, label);
    let low = 0;

    let high = roll.times[stage];

    for (let i = 0; i < 26; i++) {
      const mid = (low + high) / 2;

      if (rollBeat(roll, stage, mid)[1] < (start + end) / 2) {
        low = mid;
      } else {
        high = mid;
      }
    }

    const samples = [
      low,
      high
    ].map(ParamRollTime => {
      const {
        point, view
      } = rollFrame(roll, views, stage, {
        ParamRollTime
      });

      const [
        x,
        y,
        w,
        h
      ] = view.box;

      return [
        view.center,
        view.material.eyes[0]
      ].map(([
        u,
        v
      ]) => {
        return point(x + w * u, y + h * v);
      });
    });

    for (let i = 0; i < samples[0].length; i++) {
      const [
        x,
        y
      ] = samples[0][i];

      const [
        u,
        v
      ] = samples[1][i];

      assert.ok(Math.hypot(x - u, y - v) < (i ? 11 : 7), `${label}/${index} 换图跳动`);
    }
  }
}

/**
 * 在提交给渲染器的同一段缓冲中跟踪六块纹理，并比较回正前后的实际位置。
 * @param kind 物种。
 * @param stage 年龄序号。
 * @returns {void} 无返回值。
 */
function cycle(kind, stage) {
  const {
    atlas
  } = petAtlas(kind, stage);

  const {
    views, id
  } = atlas.layers.find(layer => {
    return layer.action === "Roll";
  });

  const label = `${kind}/${stage}`;

  const rig = createRig(kind, atlas, stage);

  const {
    offset, count
  } = rig.ranges.find(part => {
    return part.id === id;
  });

  const active = rig.vertices.subarray(offset * 8, (offset + count) * 8);

  const duration = rollPeriod(kind, stage);

  const {
    advance
  } = createAnimator(kind);

  const input = {
    kind,
    stage,
    pose: "idle",
    action: "roll",
    scene: "garden"
  };

  const seen = new Set();

  const rotations = [
    0
  ];

  rig.update(advance(input, 0), undefined, false);

  const initial = new Float32Array(active);

  for (let i = 1; i <= 72; i++) {
    const frame = advance(input, duration / 72);

    const last = rotations.at(-1);

    rig.update(frame, undefined, false, parts => {
      const part = parts[id];

      if (i < 72) {
        assert.ok(part.angle >= last && part.angle <= 360, label);
        rotations.push(part.angle);
      }

      assert.equal(active[7], 1, label);
      assert.equal(active[2] * 2048, part.view.frame[0], label);
      assert.equal(active[3] * 2048, part.view.frame[1], label);
      seen.add(active[2] * 2048 + active[3]);
    });

    if (i === 32) {
      const frozen = new Float32Array(active);

      rig.update(advance({
        ...input,
        paused: true
      }, 1), undefined, false);
      assert.deepEqual(active, frozen, label);
    }
  }

  assert.equal(seen.size, 6, label);
  assert.ok(rotations.at(-1) > 359, label);
  assert.ok(initial.every((value, i) => {
    return Math.abs(value - active[i]) < .001;
  }), `${label} 首尾不一致`);
  checkCuts(registry(kind).roll, stage, views, label);
}

for (const kind of kinds) {
  if (kind !== "cat") {
    test(`${kind} 三龄翻滚走过六个视角且完整回正`, () => {
      for (const stage of [
        0,
        1,
        2
      ]) {
        cycle(kind, stage);
      }
    });
  }
}

test("拒绝缺失或越界的翻滚分镜", () => {
  const {
    atlas
  } = petAtlas("dog");

  const {
    views
  } = atlas.layers.find(layer => {
    return layer.action === "Roll";
  });

  views[5].frame[0] = 2048;
  assert.throws(() => {
    createRig("dog", atlas);
  }, /翻滚分镜/u);
  views.pop();
  assert.throws(() => {
    createRig("dog", atlas);
  }, /翻滚分镜/u);
});
