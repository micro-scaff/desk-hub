/** 从奶糖的实际掌底、头颈与口鼻关节验证三阶段的承重和接触顺序。 */
import assert from "node:assert/strict";
import test from "node:test";

import animator from "@/modules/pets/model/cat/animator";
import sample from "@/modules/pets/model/cat/motion/sample";
import parts from "@/modules/pets/model/cat/parts";
import skeleton from "@/modules/pets/model/cat/rig/skeleton";
import profiles from "@/modules/pets/model/cat/stages/profiles";

const legs = [
  "FR",
  "FL",
  "HR",
  "HL"
];

/**
 * 记录接地爪掌的横坐标，检查已着地的爪子是否在身体运动时滑动。
 * @param p 当前动作参数。
 * @param stage 成长阶段。
 * @param last 前一帧的接地点。
 * @param label 当前测试动作与帧次。
 * @returns 当前帧仍在承重的脚和位置。
 */
function contacts(p, stage, last, label) {
  const shape = parts(p, stage);

  const planted = new Map();

  for (const id of legs) {
    if (p[`ParamLift${id}`] >= 1e-7) {
      continue;
    }

    const joint = id.startsWith("F") ? profiles[stage].arm : profiles[stage].haunch;

    const [
      x,
      y
    ] = shape[`${id}Paw`].point(joint.toe, (joint.sole - .8) / .2);

    assert.ok(Math.abs(y - (id.endsWith("R") ? 231 : 227.5)) < .001, `${label} ${id} 离地`);
    assert.ok(!last.has(id) || Math.abs(x - last.get(id)) < .01, `${label} ${id} 滑动`);
    planted.set(id, x);
  }

  return planted;
}

for (const stage of [
  0,
  1,
  2
]) {
  test(`${stage} 起坐、伸展时交替挪动双爪，另外三只爪掌在整个支撑期保持静止`, () => {
    for (const action of [
      "sit",
      "rise",
      "stretch"
    ]) {
      let last = new Map();

      const order = [];

      for (let i = 0; i <= 420; i++) {
        const p = sample({
          stage
        }, action, i / 60, i / 60);

        const label = `${stage} ${action} 第 ${i} 帧`;

        const current = contacts(p, stage, last, label);

        assert.ok(current.size >= 3, label);

        for (const leg of last.keys()) {
          if (!current.has(leg)) {
            order.push(leg);
          }
        }

        last = current;
      }

      const sequence = {
        sit: "HL HR HR HL",
        rise: "HR HL HL HR",
        stretch: "FL FR FR FL"
      };

      assert.equal(order.slice(0, 4).join(" "), sequence[action]);
    }
  });

  test(`${stage} 睡熟后头枕前掌，装睡先动耳再单眼偷看，翻身收腿后回正`, () => {
    const rest = sample({
      stage
    }, "sleep", 2, 2);

    const listening = sample({
      stage
    }, "pretend", 1.2, 1.2);

    const peek = sample({
      stage
    }, "pretend", 1.7, 1.7);

    assert.equal(rest.resting, 1);
    assert.equal(rest.eyeL + rest.eyeR, 0);
    assert.ok(Math.abs(skeleton(rest, stage).head[1] - (stage === 0 ? 168 : 178)) < .5);
    assert.ok(listening.earR > .2 && !listening.eyeR);
    assert.ok(peek.eyeL < .1 && peek.eyeR > .9 && peek.resting < 1);

    const inverted = sample({
      stage
    }, "roll", 1.61, 1.61);

    const landed = sample({
      stage
    }, "roll", 3.93, 3.93);

    assert.equal(skeleton(inverted, stage).flip, 1);
    assert.ok(skeleton(landed, stage).flip < 1e-7);
    assert.equal(contacts(landed, stage, new Map(), "翻滚").size, 4);
  });

  test(`${stage} 梳洗先换重再触脸，闭眼擦脸时收舌，哈欠先吸气再张口`, () => {
    const load = sample({
      stage
    }, "wash", .41, .41);

    const lick = sample({
      stage
    }, "wash", 1.32, 1.32);

    const wash = sample({
      stage
    }, "wash", 2.05, 2.05);

    const scratch = sample({
      stage
    }, "scratch", 1.56, 1.56);

    assert.ok(load.ParamPressureFL > 0 && !load.paw);
    assert.ok(lick.tongue > .9 && lick.paw > .58 && lick.paw < .65);
    assert.ok(wash.paw === 1 && !wash.tongue && !wash.eyeR);
    assert.ok(scratch.scratch > .85 && !scratch.paw && !scratch.eyeR);
    assert.ok(sample({
      stage
    }, "lick", 1.9, 1.9).tongue > .9);

    const inhale = sample({
      stage
    }, "yawn", .32, .32);

    const open = sample({
      stage
    }, "yawn", 1.35, 1.35);

    assert.ok(inhale.front < 0 && !inhale.mouth);
    assert.ok(!open.eyeL && !open.eyeR && open.mouth > .98 && open.tongue > .5);
    assert.equal(sample({
      stage
    }, "yawn", 2.21, 2.21).mouth, 0);
  });

  test(`${stage} 坐稳后伏睡，中途切换到进食时不拖脚，也不继续把下巴压在爪子上`, () => {
    const actor = animator();

    const input = {
      stage,
      scene: "garden",
      kind: "cat",
      pose: "idle"
    };

    actor.advance({
      ...input,
      catAction: "sit"
    }, 0);

    let frame = actor.advance({
      ...input,
      catAction: "sit"
    }, 2);

    let last = contacts(frame, stage, new Map(), "坐下");

    for (const catAction of [
      "sleep",
      "feed"
    ]) {
      const next = {
        ...input,
        catAction
      };

      assert.deepEqual(actor.advance(next, 0), frame);

      for (let i = 1; i <= 42; i++) {
        frame = actor.advance(next, .01);
        assert.ok(frame.resting <= frame.lie + 1e-6);
        last = contacts(frame, stage, last, `${catAction} 第 ${i} 帧`);
        assert.ok(last.size >= 2);
      }
    }

    assert.equal(frame.resting, 0);
  });
}
