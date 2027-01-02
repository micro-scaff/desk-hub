/** 验证使用模板的四足物种关节与狗狗的专属迈步轨迹。 */
import assert from "node:assert/strict";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";
import parts from "@/modules/pets/model/rig/parts";
import catalog from "@/modules/pets/species/catalog";

import inspectControl from "./helpers/inspectControl.mjs";

// 沿弯曲后的腿部中心线测量，肩踝直线距离本身会在抬脚时缩短。
function legLength(part, end) {
  let length = 0;

  let last = part.point(0, 0);

  for (let i = 1; i <= 24; i++) {
    const next = part.point(0, end * i / 24);

    length += Math.hypot(next[0] - last[0], next[1] - last[1]);
    last = next;
  }

  return length;
}

// 原画局部坐标中的掌根高度，随骨架变化。
const ankles = {
  dog: 63,
  rabbit: 44,
  hamster: 44,
  "guinea-pig": 44,
  chinchilla: 44,
  hedgehog: 36,
  ferret: 44,
  squirrel: 44,
  "sugar-glider": 44,
  fox: 44,
  "red-panda": 44,
  capybara: 36
};

for (const [
  kind,
  pet
] of Object.entries(catalog)) {
  const end = ankles[pet.skeleton];

  if (!end) {
    continue;
  }

  test(`${kind} 多档速度下地面步态的腿长保持稳定`, () => {
    for (const period of [
      320,
      440,
      600,
      960
    ]) {
      const driver = actor();

      const lengths = {
        FL: [],
        FR: [],
        HL: [],
        HR: []
      };

      function sampleStep(i) {
        const frame = driver.advance({
          kind,
          stage: 0,
          pose: "run",
          scene: "desktop",
          gait: {
            period,
            phase: () => {
              return i / 96 * 2 * Math.PI * Math.max(.66, pet.motion.stride);
            }
          }
        }, 0);

        // 伸展飞膜时四肢向镜头两侧展开，投影长度随角度变化。
        if (frame.ParamGlide > 0) {
          return;
        }

        const pose = parts(kind, frame, {});

        for (const [
          id,
          values
        ] of Object.entries(lengths)) {
          values.push(legLength(pose[`Base_LegFar${id}`] ?? pose[`Base_Leg${id}`], end));
        }

        if (pet.skeleton !== "dog") {
          return;
        }

        for (const pair of [
          "F",
          "H"
        ]) {
          const near = pose[`Paws_Foot${pair}L`].point(0, 0);

          const far = pose[`Paws_Foot${pair}R`].point(0, 0);

          assert.ok(Math.hypot(near[0] - far[0], near[1] - far[1]) > 10, `${period} ${i} ${pair}`);
        }
      }

      for (let i = 0; i < 96; i++) {
        sampleStep(i);
      }

      for (const [
        id,
        values
      ] of Object.entries(lengths)) {
        assert.ok(values.length > 20, `${period} ${id} 缺少地面取样`);
        assert.ok(Math.max(...values) / Math.min(...values) < 1.06, `${period} ${id}`);
      }
    }
  });
}

for (const [
  kind,
  definition
] of Object.entries(catalog)) {
  if (definition.skeleton !== "dog") {
    continue;
  }

  test(`${kind} 迈步时肘部先行，腕部随后展开，翻转的趾尖不穿过地面`, () => {
    for (const period of [
      510,
      760,
      960
    ]) {
      const driver = actor();

      const samples = Array.from({
        length: 120
      }, (_value, i) => {
        const frame = driver.advance({
          kind,
          scene: "desktop",
          pose: "run",
          stage: 0,
          gait: {
            period,
            phase: () => {
              return 2 * Math.PI * catalog[kind].motion.stride * i / 120;
            }
          }
        }, 1 / 60);

        return {
          frame,
          rig: parts(kind, frame, {})
        };
      });

      for (const id of [
        "FL",
        "FR",
        "HL",
        "HR"
      ]) {
        const poses = samples.map(({
          rig, frame
        }) => {
          const limb = rig[`Base_Leg${id}`];

          const paw = rig[`Paws_Foot${id}`];

          return {
            elbow: limb.point(0, 38)[0],
            wrist: limb.point(0, 50)[0],
            tip: paw.point(13, 12)[0],
            bottom: Math.max(paw.point(-13, 12)[1], paw.point(0, 14)[1], paw.point(13, 12)[1]),
            lift: frame[`ParamLift${id}`]
          };
        });

        const floor = poses.find(pose => {
          return !pose.lift;
        }).bottom;

        assert.ok(poses.every(pose => {
          return pose.bottom <= floor + .01;
        }), `${period} ${id} 趾尖穿地`);

        if (id.startsWith("F")) {
          const peak = key => {
            const values = poses.map(pose => {
              return pose[key];
            });

            return values.indexOf(Math.max(...values));
          };

          assert.ok(peak("elbow") < peak("wrist") && peak("wrist") < peak("tip"), `${period} ${id} 关节次序`);
        }
      }
    }
  });

  test(`${kind} 三个成长阶段迈步、伸爪、转身时肩髋与腕踝连续，远侧前掌和前腿一起切换遮挡`, async () => {
    const {
      sample, transition, mask, layers
    } = await inspectControl(kind);

    assert.ok(layers.get("Paws_FootFR").offset < layers.get("Base_Body").offset);
    assert.ok(layers.get("Paws_FootFrontFR").offset > layers.get("Base_Body").offset);

    function connected(label) {
      const torso = mask("Base_Body");

      for (const id of [
        "FL",
        "FR",
        "HL",
        "HR"
      ]) {
        const leg = id === "FR" ? mask("Base_LegFR", "Base_LegFarFR") : mask(`Base_Leg${id}`);

        const paw = id === "FR" ? mask("Paws_FootFR", "Paws_FootFrontFR") : mask(`Paws_Foot${id}`);

        assert.ok(leg.intersection(torso).size > 350, `${label} ${id} 肩髋脱节`);
        assert.ok(leg.intersection(paw).size > 45, `${label} ${id} 末端脱节`);
      }
    }

    for (const stage of [
      0,
      1,
      2
    ]) {
      for (let i = 0; i < 20; i++) {
        sample(stage, "run", i / 24);
        connected(`${stage} 迈步 ${i}`);
        assert.equal(mask("Paws_FootFrontFR").size, 0);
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
        connected(`${stage} ${pose}`);

        for (const dt of [
          .06,
          .11,
          .15
        ]) {
          transition(stage, pose, "run", .42, dt);
          connected(`${stage} ${pose} 起身 ${dt}`);
          transition(stage, "run", pose, .21, dt);
          connected(`${stage} ${pose} 收脚 ${dt}`);
        }
      }
    }
  });

  test(`${kind} 原地起身和停步时，换脚前后各有一只爪子保持原落点`, () => {
    const driver = actor();

    const seated = {
      kind,
      scene: "garden",
      pose: "idle",
      stage: 0
    };

    const walking = {
      ...seated,
      pose: "run"
    };

    driver.advance(seated, 0);

    for (const input of [
      walking,
      seated
    ]) {
      const anchors = {};

      const duration = 1 / (input === walking ? 6 : 4.5);

      for (let index = 0; index <= 20; index++) {
        const frame = driver.advance(input, index ? duration / 20 : 0);

        const rig = parts(kind, frame, {});

        const standing = input === walking ? index > 10 : index < 10;

        const id = standing ? "FR" : "HL";

        const [
          x,
          y
        ] = rig[`Paws_Foot${id}`].point(0, 14);

        anchors[id] ??= {
          x,
          y
        };
        assert.ok(Math.hypot(x - anchors[id].x, y - anchors[id].y) < 1e-6, `${input.pose} ${index} ${id}`);
      }
    }
  });

  test(`${kind} 在不同步相停下时至少保留一只支撑脚`, () => {
    for (let i = 0; i < 32; i++) {
      const input = {
        kind,
        scene: "desktop",
        pose: "run",
        stage: 0,
        gait: {
          period: 900,
          phase: () => {
            return i * Math.PI / 16;
          }
        }
      };

      const {
        advance
      } = actor();

      advance(input, 0);

      for (let j = 0; j < 14; j++) {
        const p = advance({
          ...input,
          pose: "idle"
        }, 1 / 60);

        assert.ok(Math.min(p.ParamLiftHL, p.ParamLiftHR, p.ParamLiftFL, p.ParamLiftFR) < 1e-6);
      }
    }
  });
}
