/** 从注册表和真实图集验证独立骨架、动作、染色与部件连接。 */
import assert from "node:assert/strict";
import test from "node:test";

import createAnimator from "@/modules/pets/animation/createAnimator";
import * as cat from "@/modules/pets/model/cat";
import profiles from "@/modules/pets/model/cat/stages/profiles";
import * as dog from "@/modules/pets/model/dog";
import registry from "@/modules/pets/model/registry";
import createRig from "@/modules/pets/model/rig/createRig";
import catalog from "@/modules/pets/species/catalog";
import preset from "@/modules/pets/species/preset";

import inspect from "./helpers/inspectPet.mjs";
import petAtlas from "./helpers/petAtlas.mjs";

const feet = [
  "FL",
  "FR",
  "HL",
  "HR"
];

/**
 * 统计两个连续色区之间实际相接的像素，允许渲染时共用同一条边。
 * @param upper 上一段毛发的不透明像素。
 * @param lower 下一段毛发的不透明像素。
 * @returns 在四邻域或本像素内与下段相接的上段像素数。
 */
function adjacent(upper, lower) {
  let count = 0;

  for (const n of upper) {
    if (lower.has(n - 256) || lower.has(n + 256) || lower.has(n - 1) || lower.has(n + 1) || lower.has(n)) {
      count++;
    }
  }

  return count;
}

test("独立模型的定义、控制器和网格来自同一注册入口，无法借用狗狗的分层图集", () => {
  assert.equal(catalog.cat, cat.definition);
  assert.equal(registry("cat"), cat);
  assert.equal(registry("dog"), dog.model);
  assert.throws(() => {
    createRig("cat", petAtlas("dog").atlas, 1);
  });
  assert.notEqual(createAnimator("cat"), createAnimator("cat"));
  assert.notEqual(createAnimator("cat").advance, createAnimator("dog").advance);
  const {
    atlas
  } = petAtlas("cat");

  assert.deepEqual(createRig("cat", atlas).ranges, createRig("cat", atlas, 1).ranges);
});

for (const [
  stage,
  name
] of catalog.cat.atlasStages.entries()) {
  const {
    atlas
  } = petAtlas("cat", stage);

  const coat = preset("cat");

  const input = {
    kind: "cat",
    stage,
    pose: "idle",
    scene: "desktop"
  };

  test(`${name} 拒绝跨阶段图集，分区乘色、花纹、蓬松度和种子互不覆盖`, () => {
    assert.equal(atlas.stage, stage);
    assert.throws(() => {
      createRig("cat", atlas, (stage + 1) % 3);
    }, /图集不匹配/u);
    const rig = createRig("cat", atlas, stage);

    const frame = createAnimator("cat").advance(input, 0);

    /**
     * 读取当前装配后的真实顶点，不依赖颜色计算的内部实现。
     * @param id 部件标识。
     * @param overrides 本次外观修改。
     * @returns 该图层的交错顶点快照。
     */
    function layer(id, overrides = {}) {
      rig.update(frame, {
        ...coat,
        ...overrides
      }, false);
      const {
        offset, count
      } = rig.ranges.find(range => {
        return range.id === id;
      });

      return rig.vertices.slice(offset * 8, (offset + count) * 8);
    }

    const blue = {
      eyes: "#5588ee"
    };

    assert.notDeepEqual(layer("eye0", blue), layer("eye0"));
    assert.deepEqual(layer("pupil0", blue), layer("pupil0"));
    assert.deepEqual(layer("body", blue), layer("body"));
    const spotted = {
      pattern: "spots",
      intensity: 75,
      seed: 3
    };

    const spots = layer("spots", spotted);

    assert.equal(spots[7], .75);
    assert.notDeepEqual(layer("spots", {
      ...spotted,
      seed: 8
    }), spots);
    assert.deepEqual(layer("spots", spotted), spots);
    assert.equal(layer("spots")[7], 0);
    assert.notDeepEqual(layer("ruff", {
      fluffy: !coat.fluffy
    }), layer("ruff"));
  });

  test(`${name} 走跑和起停中肩髋、肘膝、腕跗与脚掌由不透明像素连续连接`, async () => {
    const {
      sample, transition, mask, layers
    } = await inspect("cat", stage);

    assert.ok(layers.get("FLPaw").offset < layers.get("body").offset);
    assert.ok(layers.get("FRPaw").offset > layers.get("body").offset);
    sample(stage, "idle", .1);
    const head = mask("face").size;

    /**
     * 检查肩髋的覆盖面积和整腿毛发的接缝，排除空白背景相接。
     * @param label 取样时刻。
     * @returns {void} 无返回值。
     */
    function connected(label) {
      const torso = mask("body", "ruff");

      const headRatio = Math.sqrt(mask("face").size / head);

      assert.ok(Math.abs(headRatio - 1) < .05, label);

      for (const foot of feet) {
        const upper = mask(`${foot}Upper`);

        const lower = mask(`${foot}Lower`);

        const sock = mask(`${foot}Sock`);

        const paw = mask(`${foot}Paw`);

        assert.ok(torso.intersection(upper).size > 350, `${foot} ${label} 肩髋脱节`);
        assert.ok(adjacent(upper, lower) >= 12, `${foot} ${label} 肘膝脱节`);
        assert.ok(adjacent(lower, sock) >= 12, `${foot} ${label} 腕跗脱节`);
        assert.ok(adjacent(sock, paw) >= 12, `${foot} ${label} 掌根脱节`);
      }
    }

    for (let i = 0; i < 16; i++) {
      sample(stage, "run", i / 24);
      connected(`迈步 ${i}`);
    }

    for (const pose of [
      "idle",
      "play",
      "feed",
      "rest",
      "stretch",
      "pet"
    ]) {
      sample(stage, pose, .42);
      connected(pose);

      for (const dt of [
        .06,
        .11,
        .15
      ]) {
        transition(stage, pose, "run", .42, dt);
        connected(`${pose} 起步 ${dt}`);
        transition(stage, "run", pose, .21, dt);
        connected(`${pose} 停步 ${dt}`);
      }
    }
  });

  test(`${name} 双向走、跑时四只掌垫的接地点抵消桌面位移`, () => {
    const rig = createRig("cat", atlas, stage);

    const paws = rig.ranges.filter(layer => {
      return layer.id.endsWith("Paw");
    });

    assert.equal(paws.length, 4);

    /**
     * 通过真实网格底边取样掌垫中心，避免把落地受压产生的横向展开当成滑步。
     * @param period 路线周期，单位毫秒。
     * @param left 是否向左移动。
     * @returns {void} 无返回值。
     */
    function check(period, left) {
      const driver = createAnimator("cat");

      const anchors = new Map();

      const landed = new Set();

      let turns = 0;

      const running = {
        ...input,
        pose: "run",
        gait: {
          period,
          phase: () => {
            return 2 * Math.PI * turns;
          }
        }
      };

      for (let i = 0; i <= 72; i++) {
        turns = i / 72;
        const frame = driver.advance(running, period / 72_000);

        rig.update(frame, coat, left);

        for (const paw of paws) {
          const id = paw.id.slice(0, 2);

          if (frame[`ParamLift${id}`] > 0 || frame.jump > 0) {
            anchors.delete(id);
          } else {
            const {
              toe
            } = profiles[stage][id[0] === "F" ? "arm" : "haunch"];

            const start = (paw.offset + paw.count - 4) * 8;

            const x = rig.vertices[start] * (1 - toe) + rig.vertices[start + 24] * toe;

            const projected = x + (left ? -1 : 1) * turns * 256 * .6;

            if (anchors.has(id)) {
              landed.add(id);
              assert.ok(Math.abs(projected - anchors.get(id)) < .0001, `${period} ${left} ${id} 第 ${i} 帧滑步`);
            } else {
              anchors.set(id, projected);
            }
          }
        }
      }

      assert.equal(landed.size, 4);
    }

    for (const period of [
      450,
      600,
      760,
      960
    ]) {
      check(period, true);
      check(period, false);
    }
  });
}
