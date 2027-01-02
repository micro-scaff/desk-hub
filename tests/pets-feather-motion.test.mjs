/** 通过正式预览时钟和关节投影，核对四种鸟和两种爬宠的动作识别度与接地。 */
import assert from "node:assert/strict";
import test from "node:test";

import actions from "@/modules/pets/animation/actions";
import createAnimator from "@/modules/pets/animation/createAnimator";
import registry from "@/modules/pets/model/registry";
import preset from "@/modules/pets/species/preset";

const kinds = [
  "parrot",
  "chick",
  "duck",
  "penguin",
  "turtle",
  "snake"
];

const stages = [
  0,
  1,
  2
];

/**
 * 跟踪头部边缘、眼睛和嘴部，忽略玩具与外观，避免同一姿势只换道具。
 * @param input 动作试播输入。
 * @returns 四秒内取整到十分之一像素的关节轨迹。
 */
function track(input) {
  const {
    kind, stage
  } = input;

  const {
    advance
  } = createAnimator(kind);

  const {
    parts, palette
  } = registry(kind);

  const {
    parameters
  } = palette(preset(kind), [], stage);

  const points = [];

  advance(input, 0);

  for (let i = 0; i < 24; i++) {
    const frame = advance(input, 1 / 6);

    const joints = parts({
      ...frame,
      ...parameters
    }, stage);

    const mouth = joints.Nose_Jaw ?? joints.Mandible ?? joints.Mouth;

    points.push(...joints.Base_Head.point(40, -25), ...joints.Eyes_IrisL.point(0, 0), ...mouth.point(0, 6), frame.ParamEyeROpen);
  }

  assert.ok(points.every(value => {
    return Number.isFinite(value);
  }), `${kind} ${input.action}`);

  return points.map(value => {
    return Math.round(10 * value);
  }).join(",");
}

for (const kind of kinds) {
  test(`${kind} 的 31 个动作在三个年龄都有可区分的面部轨迹`, () => {
    for (const stage of stages) {
      const seen = new Map();

      for (const action of actions) {
        const signature = track({
          kind,
          stage,
          action,
          pose: "idle",
          scene: "garden"
        });

        assert.ok(!seen.has(signature), `${stage} 的 ${action} 和 ${seen.get(signature)} 重复`);
        seen.set(signature, action);
      }

      assert.equal(seen.size, 31);
    }
  });

  test(`${kind} 试播停步保持静止，眨眼、装睡与睡眠定格一致，玩具和食物依次退场`, () => {
    for (const stage of stages) {
      const {
        advance
      } = createAnimator(kind);

      const base = {
        kind,
        stage,
        pose: "idle",
        scene: "garden"
      };

      const stop = {
        ...base,
        action: "stop"
      };

      assert.equal(advance(stop, 0).ParamRun, 1);

      for (let i = 1; i <= 30; i++) {
        const frame = advance(stop, .25);

        if (i >= 12) {
          assert.equal(frame.ParamRun, 0);
        }
      }

      for (const action of [
        "blink",
        "sleep",
        "pretend"
      ]) {
        const still = {
          ...base,
          action,
          reduced: true
        };

        const frame = advance(still, 0);

        const eyes = frame.ParamEyeLOpen + frame.ParamEyeROpen;

        assert.ok(action === "pretend" ? eyes > .5 : eyes === 0, action);
        assert.deepEqual(advance(still, 2), frame);
      }

      for (const action of [
        "pounce",
        "feed",
        "pounce"
      ]) {
        const input = {
          ...base,
          action
        };

        for (let i = 0; i < 30; i++) {
          const frame = advance(input, 1 / 60);

          assert.equal(frame.ParamFeed * frame.ParamPlay, 0);
          const layers = registry(kind).parts(frame, stage);

          const bite = (layers.Bite ?? layers.Grain)?.alpha ?? 0;

          const spray = (layers.Spray ?? layers.Powder)?.alpha ?? 0;

          assert.ok(bite <= frame.ParamFeed);
          assert.ok(spray <= frame.ParamPlay);
          assert.ok((layers.Bubble?.alpha ?? 0) <= frame.ParamPlay);

          if (i === 29) {
            assert.equal(action === "feed" ? frame.ParamFeed : frame.ParamPlay, 1);
          }
        }
      }
    }
  });
}

/**
 * 取脚掌底部同一位置，检查支撑期的投影是否抵消桌面前进距离。
 * @param kind 物种。
 * @param stage 年龄。
 * @param feet 本物种的足部标识。
 * @returns {void} 无返回值。
 */
function checkGround(kind, stage, feet) {
  const {
    parts
  } = registry(kind);

  const {
    advance
  } = createAnimator(kind);

  let turns = 0;

  const input = {
    kind,
    stage,
    scene: "desktop",
    pose: "run",
    gait: {
      period: 620,
      phase: () => {
        return 2 * Math.PI * turns;
      }
    }
  };

  const planted = new Map();

  for (let i = 0; i <= 120; i++) {
    turns = i / 120;
    const frame = advance(input, .62 / 120);

    const joints = parts(frame, stage);

    const label = `${kind} ${stage} 第 ${i} 帧`;

    for (const id of feet) {
      if (frame[`ParamLift${id}`] > 1e-6) {
        planted.delete(id);
      } else {
        const [
          x,
          y
        ] = joints[`Paws_Foot${id}`].point(0, kind === "turtle" ? 57 : 0);

        const projected = x + turns * .6 * 256;

        if (planted.has(id)) {
          const anchor = planted.get(id);

          assert.ok(Math.hypot(anchor.x - projected, anchor.y - y) < .05, `${label} ${id} 滑步`);
        } else {
          planted.set(id, {
            x: projected,
            y
          });
        }
      }
    }

    if (kind === "chick" && frame.ParamJump < -1e-5) {
      assert.equal(planted.size, 0, label);
    } else {
      assert.ok(planted.size >= feet.length - 1, label);
    }
  }
}

test("龟足三点支撑，鸭和企鹅轮流换脚，雏鸡只在腾空时双脚离地", () => {
  for (const kind of [
    "turtle",
    "duck",
    "chick",
    "penguin"
  ]) {
    const feet = kind === "turtle" ? [
      "HL",
      "FL",
      "HR",
      "FR"
    ] : [
      "L",
      "R"
    ];

    for (const stage of stages) {
      checkGround(kind, stage, feet);
    }
  }
});
