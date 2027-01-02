/** 检查六种小宠的分龄预览、落掌、腾空和道具交接。 */
import assert from "node:assert/strict";
import test from "node:test";

import actions from "@/modules/pets/animation/actions";
import createAnimator from "@/modules/pets/animation/createAnimator";
import createRig from "@/modules/pets/model/rig/createRig";

import petAtlas from "./helpers/petAtlas.mjs";

const toys = {
  rabbit: "WillowRing",
  hamster: "Wheel",
  "guinea-pig": "Daisy",
  chinchilla: "SandBath",
  hedgehog: "Chestnut",
  capybara: "Tub"
};

const feet = [
  "FL",
  "FR",
  "HL",
  "HR"
];

/**
 * 量化实际可见图层的角点和透明度。隐藏关节有位移不能算作两种不同动作。
 * @param rig 已按成长阶段组装的角色。
 * @returns 画面内各层的定位信息。
 */
function silhouette(rig) {
  const samples = [];

  for (const layer of rig.ranges) {
    const start = layer.offset * 8;

    const opacity = Math.round(100 * rig.vertices[start + 7]);

    if (opacity > 0) {
      const x = Math.round(10 * rig.vertices[start]);

      const y = Math.round(10 * rig.vertices[start + 1]);

      assert.ok(Number.isFinite(x + y), layer.id);
      samples.push(layer.id, x, y, opacity);
    }
  }

  return samples.join(",");
}

/**
 * 检查一次完整的路线周期，分别记录每只支撑脚着地时的世界坐标。
 * @param kind 物种标识。
 * @param period 每个路线周期持续的毫秒数。
 * @returns {void} 无返回值。
 */
function checkGait(kind, period) {
  const driver = createAnimator(kind);

  let turns = 0;

  const gait = {
    period,
    phase: () => {
      return 2 * Math.PI * turns;
    }
  };

  const planted = new Map();

  const contacted = new Set();

  let airborne = false;

  for (let i = 0; i <= 180; i++) {
    turns = i / 180;
    const frame = driver.advance({
      kind,
      stage: 1,
      scene: "desktop",
      pose: "run",
      gait
    }, period / 180_000);

    for (const foot of feet) {
      if (frame[`ParamLift${foot}`] > 1e-7) {
        assert.ok(frame[`ParamPressure${foot}`] < .00001);
        planted.delete(foot);
      } else {
        const x = turns * 256 * .6 + frame[`ParamStep${foot}`];

        if (planted.has(foot)) {
          contacted.add(foot);
          assert.ok(Math.abs(x - planted.get(foot)) < .0001, `${period} ${i} ${foot}`);
        }

        planted.set(foot, x);
      }
    }

    if (frame.ParamJump < -5) {
      assert.equal(planted.size, 0);
    }

    airborne ||= planted.size === 0;
  }

  assert.equal(contacted.size, 4);
  assert.equal(airborne, kind === "rabbit" || kind === "chinchilla");
}

for (const [
  kind,
  toy
] of Object.entries(toys)) {
  test(`${kind} 三个年龄的 31 项预览动作各自有可见的轨迹`, () => {
    const cadences = new Set();

    for (let stage = 0; stage < 3; stage++) {
      const trajectories = new Map();

      const {
        atlas
      } = petAtlas(kind, stage);

      const rig = createRig(kind, atlas, stage);

      for (const action of actions) {
        const driver = createAnimator(kind);

        const input = {
          kind,
          stage,
          scene: "garden",
          pose: "idle",
          action
        };

        const path = [];

        const cadence = [];

        for (let i = 0; i <= 18; i++) {
          const frame = driver.advance(input, .157);

          rig.update(frame, undefined, false);
          path.push(silhouette(rig));
          cadence.push(frame.ParamLiftFR.toFixed(2));
        }

        if (action === "run") {
          cadences.add(cadence.join(","));
        }

        const key = path.join("|");

        assert.ok(!trajectories.has(key), `${stage} ${action} 与 ${trajectories.get(key)} 相同`);
        trajectories.set(key, action);
      }

      assert.equal(trajectories.size, 31);
    }

    assert.equal(cadences.size, 3);
  });

  test(`${kind} 变速路线的支撑掌抵消位移，腾空时四掌卸力`, () => {
    checkGait(kind, 420);
    checkGait(kind, 870);
  });

  test(`${kind} 梳洗时手臂和爪子依次遮挡脸颊，收爪后恢复图集层次`, () => {
    const {
      atlas
    } = petAtlas(kind);

    const rig = createRig(kind, atlas);

    const original = new Uint16Array(rig.indices);

    const driver = createAnimator(kind);

    const input = {
      kind,
      stage: 1,
      scene: "garden",
      pose: "idle"
    };

    /**
     * 查找当前图层首个顶点在三角形索引里的绘制顺序。
     * @param id 当前部件的标识。
     * @returns 该层首次绘制时的索引。
     */
    function rank(id) {
      const part = rig.ranges.find(range => {
        return range.id === id;
      });

      return rig.indices.indexOf(part.offset);
    }

    for (const action of [
      "wash",
      "scratch"
    ]) {
      const washing = {
        ...input,
        action
      };

      rig.update(driver.advance(washing, 0), undefined, false);
      rig.update(driver.advance(washing, 1.72), undefined, false);

      const limbs = rig.ranges.filter(layer => {
        return layer.id.startsWith("Base_Leg") && rig.vertices[layer.offset * 8 + 7] > .5 && rank(layer.id) > rank("Base_Head");
      });

      assert.ok(limbs.length > 0, action);

      for (const limb of limbs) {
        const paw = limb.id.replace("Base_Leg", "Paws_Foot");

        assert.ok(rank(paw) > rank(limb.id), paw);
      }

      rig.update(driver.advance(input, .35), undefined, false);
      assert.deepEqual(rig.indices, original);
    }
  });

  test(`${kind} 从玩具切换为进食再切回，旧道具先离场`, () => {
    const driver = createAnimator(kind);

    const {
      atlas
    } = petAtlas(kind);

    const rig = createRig(kind, atlas);

    const input = {
      kind,
      stage: 1,
      scene: "garden",
      pose: "play"
    };

    const treat = rig.ranges.find(layer => {
      return layer.id === "Treat";
    });

    const prop = rig.ranges.find(layer => {
      return layer.id === toy;
    });

    driver.advance(input, 0);
    driver.advance(input, .38);

    for (const pose of [
      "feed",
      "play"
    ]) {
      for (let i = 0; i <= 18; i++) {
        const frame = driver.advance({
          ...input,
          pose
        }, 1 / 60);

        rig.update(frame, undefined, false);
        const food = rig.vertices[treat.offset * 8 + 7];

        const play = rig.vertices[prop.offset * 8 + 7];

        assert.equal(food * play, 0, `${pose} 第 ${i} 帧`);

        if (i === 18) {
          assert.ok((pose === "feed" ? food : play) > .9);
        }
      }
    }
  });
}
