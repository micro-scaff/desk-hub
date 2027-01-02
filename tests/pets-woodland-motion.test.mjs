/** 检查犬类、林地和树栖宠物在三阶段的独立试播、足端锁定与腾空动作。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import actions from "@/modules/pets/animation/actions";
import createAnimator from "@/modules/pets/animation/createAnimator";
import createRig from "@/modules/pets/model/rig/createRig";
import catalog from "@/modules/pets/species/catalog";
import schema from "@/modules/pets/species/config";
import raster from "@/modules/pets/renderer/canvas2d/mesh/raster";

import petAtlas from "./helpers/petAtlas.mjs";

const kinds = [
  "dog",
  "ferret",
  "fox",
  "red-panda",
  "squirrel",
  "sugar-glider"
];

const feet = [
  "FL",
  "FR",
  "HL",
  "HR"
];

/**
 * 用真实图集光栅化动作极值帧，检查两侧、顶部、底部是否切到毛尖和耳廓。
 * @param kind 当前物种。
 * @param stage 当前年龄。
 * @param cases 动作与每秒 24 帧时的极值帧编号。
 * @returns {Promise<void>} 每个样本验证完成后结束。
 */
async function checkFrameEdges(kind, stage, cases) {
  const {
    atlas, texture
  } = petAtlas(kind, stage);

  const rig = createRig(kind, atlas, stage);

  const data = await sharp(texture).ensureAlpha().raw().toBuffer();

  const draw = raster(rig, {
    data,
    width: atlas.size,
    height: atlas.size
  });

  const pixels = new Uint8ClampedArray(256 * 256 * 4);

  for (const [
    action,
    index
  ] of Object.entries(cases)) {
    const driver = createAnimator(kind);

    const input = {
      kind,
      stage,
      scene: "garden",
      pose: "idle",
      action
    };

    let frame = driver.advance(input, 0);

    for (let i = 0; i < index; i++) {
      frame = driver.advance(input, 1 / 24);
    }

    rig.update(frame, schema.defaults(kind), false);
    draw(pixels, 256);
    let peak = 0;

    for (let i = 0; i < 256; i++) {
      const left = i * 256;

      const bottom = 255 * 256 + i;

      peak = Math.max(peak, pixels[i * 4 + 3], pixels[bottom * 4 + 3], pixels[left * 4 + 3], pixels[(left + 255) * 4 + 3]);
    }

    assert.ok(peak < 24, `${kind} 阶段 ${stage} 的 ${action} 第 ${index} 帧贴边，透明度为 ${peak}`);
  }
}

for (let stage = 0; stage < 3; stage++) {
  test(`阶段 ${stage} 狐狸潜行和挣扎、松鼠腾空与侧翻时均留出画幅边距`, async () => {
    await checkFrameEdges("fox", stage, {
      stalk: 66,
      struggle: 63,
      turn: 71
    });
    await checkFrameEdges("squirrel", stage, {
      roll: 60,
      run: 10,
      pounce: 13
    });
  });
}

test("成年犬和蜜袋鼯摆尾时均留出画幅边距", async () => {
  await checkFrameEdges("dog", 2, {
    tail: 38,
    pounce: 94
  });
  await checkFrameEdges("sugar-glider", 2, {
    tail: 81,
    struggle: 29
  });
});

/**
 * 只采集肉眼可见的姿态，忽略头身尺寸和过渡状态。
 * @param frame 完整关节帧。
 * @returns 统一精度、顺序和缺省值的关节坐标。
 */
function pose(frame) {
  const keys = [
    "HeadX",
    "HeadY",
    "AngleX",
    "AngleZ",
    "MouthOpenY",
    "EyeLOpen",
    "EyeROpen",
    "Tail",
    "Jump",
    "Run",
    "Bob",
    "StepFL",
    "LiftFL",
    "StepFR",
    "LiftFR",
    "Groom",
    "Raise"
  ];

  return keys.map(key => {
    return Math.round(100 * (frame[`Param${key}`] ?? 0));
  }).join(",");
}

for (const kind of kinds) {
  test(`${kind} 三个年龄的 31 项独立试播都产生可辨认的关节轨迹`, () => {
    const stages = new Set();

    for (let stage = 0; stage < 3; stage++) {
      const motions = new Map();

      for (const action of actions) {
        const animator = createAnimator(kind);

        const input = {
          kind,
          stage,
          scene: "garden",
          pose: "idle",
          action
        };

        const samples = [];

        for (let i = 0; i < 50; i++) {
          const frame = animator.advance(input, .083);

          assert.ok(Object.values(frame).every(value => {
            return Number.isFinite(value);
          }), `${stage} ${action} 第 ${i} 帧`);
          assert.ok(frame.ParamEyeLOpen >= 0 && frame.ParamEyeLOpen <= 1);
          assert.ok(frame.ParamEyeROpen >= 0 && frame.ParamEyeROpen <= 1);
          samples.push(pose(frame));
        }

        const trace = samples.join("/");

        assert.ok(new Set(samples).size > 2, `${stage} ${action} 没有动作`);
        assert.ok(!motions.has(trace), `${stage} ${action} 与 ${motions.get(trace)} 重复`);
        motions.set(trace, action);

        if (action === "run") {
          stages.add(trace);
        }
      }

      assert.equal(motions.size, 31);
    }

    assert.equal(stages.size, 3);
  });

  test(`${kind} 沿路线调速时每只支撑脚都抵消地面位移`, () => {
    const animator = createAnimator(kind);

    const {
      stride
    } = catalog[kind].motion;

    const anchors = new Map();

    const contacts = new Set();

    let distance = 0;

    const gait = {
      period: 580,

      /** @returns 路线距离对应的弧度。 */
      phase() {
        return 2 * Math.PI * distance;
      }
    };

    const input = {
      kind,
      stage: 1,
      pose: "run",
      scene: "desktop",
      gait
    };

    for (let i = 0; i <= 280; i++) {

      // 路线上先慢后快，真实步频不受动画帧间隔影响。
      distance = stride * (i / 210 + (i / 280) ** 2);
      const frame = animator.advance(input, .016);

      for (const id of feet) {
        const pressure = frame[`ParamPressure${id}`];

        assert.ok(pressure >= 0 && pressure <= 1);

        if (frame[`ParamLift${id}`] > 0) {
          anchors.delete(id);
        } else {
          assert.equal(frame.ParamGlide ?? 0, 0);
          assert.equal(Math.abs(frame.ParamJump ?? 0), 0);
          const world = frame[`ParamStep${id}`] + 256 * .6 * distance;

          if (anchors.has(id)) {
            assert.ok(Math.abs(world - anchors.get(id)) < 1e-6, `${id} 在第 ${i} 帧滑步`);
            contacts.add(id);
          } else {
            anchors.set(id, world);
          }
        }
      }
    }

    assert.equal(contacts.size, 4);
  });
}

test("蜜袋鼯攀行时收膜、短跳半展、滑翔时充分展开", () => {
  const spreads = {
    walk: 0,
    trot: .83,
    run: 1
  };

  for (const [
    action,
    expected
  ] of Object.entries(spreads)) {
    const animator = createAnimator("sugar-glider");

    const input = {
      kind: "sugar-glider",
      stage: 1,
      scene: "garden",
      pose: "idle",
      action
    };

    let spread = 0;

    for (let i = 0; i < 120; i++) {
      const frame = animator.advance(input, 1 / 60);

      spread = Math.max(spread, frame.ParamGlide);

      if (frame.ParamGlide > 0) {
        assert.ok(frame.ParamJump < 0);
      }
    }

    assert.equal(spread, expected);
  }
});
