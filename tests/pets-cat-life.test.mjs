/** 从实际投影检查奶糖的换重心、视线、眨眼、发声及尾巴绕行。 */
import assert from "node:assert/strict";
import test from "node:test";

import animator from "@/modules/pets/model/cat/animator";
import sample from "@/modules/pets/model/cat/motion/sample";
import parts from "@/modules/pets/model/cat/parts";
import profiles from "@/modules/pets/model/cat/stages/profiles";

const stages = [
  0,
  1,
  2
];

const paws = [
  "FR",
  "FL",
  "HR",
  "HL"
];

/**
 * 取标准动作时间下的实际关节值，排除播放倍速的影响。
 * @param stage 当前年龄。
 * @param action 展示动作。
 * @param t 标准动作秒数。
 * @returns 四肢和表情的采样值。
 */
function frame(stage, action, t) {
  return sample({
    stage,
    catAction: action
  }, action, t, t);
}

/**
 * 校验连续支撑帧的足底横坐标，以及近远两侧的地面高度。
 * @param stage 年龄序号。
 * @param action 待机或呼吸。
 * @returns {void} 无返回值。
 */
function checkContact(stage, action) {
  const planted = new Map();

  let standing = 0;

  for (let index = 0; index < 300; index++) {
    const p = frame(stage, action, index / 30);

    const layers = parts(p, stage);

    for (const id of paws) {
      const leg = id.startsWith("F") ? profiles[stage].arm : profiles[stage].haunch;

      const [
        x,
        y
      ] = layers[`${id}Paw`].point(leg.toe, (leg.sole - .8) / .2);

      if (p[`ParamLift${id}`] > 0) {
        planted.delete(id);
      } else {
        assert.ok(Math.abs((planted.get(id) ?? x) - x) < 1e-6);
        assert.ok(Math.abs(y - (id.endsWith("R") ? 231 : 227.5)) < 1e-6);
        planted.set(id, x);
      }
    }

    assert.ok(planted.size >= 3);
    standing += Number(planted.size === 4);
  }

  assert.ok(standing >= (action === "breathe" ? 300 : 210));
}

test("成长期只在开场短暂悬爪，落地后按顺序换脚，三阶段待机与呼吸时支撑足不滑动", () => {
  for (const stage of stages) {
    for (const action of [
      "idle",
      "breathe"
    ]) {
      checkContact(stage, action);
    }
  }

  assert.equal(frame(1, "idle", 0).ParamLiftFL, 38);
  assert.equal(frame(1, "idle", .8).ParamLiftFL, 0);
  assert.ok(frame(1, "idle", 1.1).ParamLiftHR > 5);
  assert.ok(frame(1, "idle", 1.6).ParamLiftFR > 5);
});

test("主动转头时眼睛先锁定目标，光标离开后眼球和颈部逐步交回自主动作", () => {
  const lead = frame(1, "look", .38);

  assert.ok(lead.gazeX > .9 && lead.yaw === 0);
  assert.ok(frame(1, "look", .9).yaw > .7);

  const cat = {
    kind: "cat",
    pose: "idle",
    catAction: "look",
    stage: 1,
    scene: "garden"
  };

  const actor = animator();

  const gaze = {
    x: -1,
    y: 0,
    weight: 1
  };

  actor.advance({
    ...cat,
    gaze
  }, 0);
  actor.advance({
    ...cat,
    gaze
  }, .4);
  const leaving = actor.advance(cat, .01);

  assert.ok(leaving.gazeX < -.8 && leaving.yaw < -.8);
  const released = actor.advance(cat, .52);

  assert.ok(released.gazeX > .9 && released.yaw > .7);
});

test("两声呼唤之间先合口，收舌早于闭嘴，成年猫回应轻于幼猫", () => {
  const calls = [];

  for (const stage of stages) {
    const inhale = frame(stage, "meow", .28);

    const first = frame(stage, "meow", .79);

    const second = frame(stage, "meow", 2.06);

    assert.ok(inhale.breath > 0 && !inhale.mouth);
    assert.ok(first.breath < 0 && first.tongue > .3 && first.pitch < 0);
    assert.ok(second.mouth > .25 && first.mouth > second.mouth);
    assert.equal(frame(stage, "meow", 1.48).mouth, 0);

    for (let i = 0; i <= 135; i++) {
      const p = frame(stage, "meow", i / 30);

      assert.ok(!p.tongue || p.mouth > 0);
    }

    calls.push(second.mouth);
  }

  assert.ok(calls[0] > calls[1] && calls[1] > calls[2]);
});

test("慢眨眼的每一帧都有连续的眼线，眼睑变透明前先完全遮住瞳孔", () => {
  for (const stage of stages) {
    for (let index = 0; index <= 165; index++) {
      const layers = parts(frame(stage, "blink", index / 100), stage);

      for (const side of [
        0,
        1
      ]) {
        const crease = layers[`resting${side}`].alpha;

        const lid = layers[`upperLid${side}`].alpha;

        assert.ok(Math.abs(1 - crease - layers[`lid${side}`].alpha) < 1e-6);

        if (lid < 1) {
          assert.equal(crease, 1);
          assert.equal(layers[`pupil${side}`].alpha, 0);
        }
      }
    }
  }
});

test("起坐时尾尖沿身体外侧落地再换层，伏睡和翻身始终留在后景", () => {
  for (const stage of stages) {
    for (const action of [
      "sit",
      "rise",
      "roll",
      "sleep",
      "pretend"
    ]) {
      let previous;

      let changes = 0;

      for (let i = 0; i < 240; i++) {
        const p = frame(stage, action, i / 60);

        const layers = parts(p, stage);

        const [
          x,
          y
        ] = layers.rearTip.point(1, .5);

        const {
          depth
        } = layers.rearTail;

        assert.equal(layers.rearTip.depth, depth);
        assert.equal(layers.rearRing.depth, depth);

        if (previous && previous.depth !== depth) {
          changes++;
          assert.ok(x < 60 && y > 205);
        }

        if (action === "sit" || action === "rise") {
          assert.ok(!previous || Math.hypot(previous.x - x, previous.y - y) < 12);
        } else {
          assert.equal(depth, 0);

          assert.ok(p.resting <= .5 || (x < 60 && y > 210));
        }

        previous = {
          x,
          y,
          depth
        };
      }

      assert.equal(changes, Number(action === "sit" || action === "rise"));
    }
  }
});

test("转身面向镜头时尾梢收在髋部后方，不能从耳朵之间透出", () => {
  for (const stage of stages) {
    for (const t of [
      1.03,
      1.1,
      1.16
    ]) {
      const layers = parts(frame(stage, "turn", t), stage);

      assert.equal(layers.rearTip.depth, 0);

      for (const u of [
        .8,
        .9,
        1
      ]) {
        const [
          x,
          y
        ] = layers.rearTip.point(u, .5);

        assert.ok(Math.abs(x - 128) < 18 && y > 78);
      }
    }
  }
});

test("摆尾时重心反向微移，尾尖在三个年龄都明显摆动，成年猫的尾根保持贴地环绕", () => {
  for (const stage of stages) {
    const points = [];

    for (let i = 0; i < 120; i++) {
      const p = frame(stage, "tail", i / 30);

      const layers = parts(p, stage);

      assert.ok(p.shift * p.tail <= 0);
      assert.equal(layers.rearTail.depth, Number(stage === 2));
      points.push(layers.rearTip.point(1, .5));
    }

    const horizontal = points.map(point => {
      return point[0];
    });

    const vertical = points.map(point => {
      return point[1];
    });

    const dx = Math.max(...horizontal) - Math.min(...horizontal);

    const dy = Math.max(...vertical) - Math.min(...vertical);

    assert.ok(Math.hypot(dx, dy) > 15);
  }
});
