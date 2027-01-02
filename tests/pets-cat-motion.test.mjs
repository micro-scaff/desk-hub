/** 验证奶糖的分层动画、足端约束、手动控制和交互中断。 */
import assert from "node:assert/strict";
import test from "node:test";

import actions from "@/modules/pets/model/cat/actions";
import animator from "@/modules/pets/model/cat/animator";
import parts from "@/modules/pets/model/cat/parts";
import profiles from "@/modules/pets/model/cat/stages/profiles";

const cat = {
  kind: "cat",
  stage: 1,
  pose: "idle",
  scene: "garden"
};

/**
 * 建立独立动作时钟，直接定位需要检查的姿势。
 * @param catAction 预览动作名称。
 * @param time 要验证的时刻，单位为秒。
 * @param stage 成长阶段序号。
 * @returns 传给猫咪网格的关节值。
 */
function sample(catAction, time, stage = 1) {
  const model = animator();

  const input = {
    ...cat,
    catAction,
    stage
  };

  model.advance(input, 0);

  return model.advance(input, time);
}

test("奶糖三个年龄都有 31 段可辨别的关节轨迹，减少动画时每段都停留在代表帧", () => {
  assert.equal(actions.length, 31);

  for (const stage of [
    0,
    1,
    2
  ]) {
    const paths = new Set();

    const model = animator();

    for (const catAction of actions) {
      const input = {
        ...cat,
        stage,
        catAction
      };

      const track = [];

      for (let i = 0; i < 144; i++) {
        const frame = model.advance(input, 1 / 30);

        assert.ok(Object.values(frame).every(value => {
          return Number.isFinite(value);
        }), catAction);

        if (i % 15 === 14) {
          track.push(Object.values(frame).map(value => {
            return Math.round(100 * value);
          }));
        }
      }

      paths.add(JSON.stringify(track));
      const still = {
        ...input,
        reduced: true
      };

      assert.deepEqual(model.advance(still, .8), model.advance(still, 2.5));
    }

    assert.equal(paths.size, actions.length);
  }
});

test("奶糖幼年伏地、成长抬前爪、成年坐稳，呼吸演示能回到四足站姿", () => {
  assert.ok(sample("idle", 0, 0).lie > .6);
  assert.equal(sample("idle", 0).ParamLiftFL, 38);
  assert.equal(sample("idle", 0, 2).sit, 1);

  for (const stage of [
    0,
    1,
    2
  ]) {
    const stand = sample("breathe", 2.2, stage);

    assert.equal(stand.lie + stand.sit + stand.ParamLiftFL, 0);
  }

  assert.equal(sample("rise", 0).sit, 1);
  assert.equal(sample("rise", 1.6).sit, 0);
  assert.equal(sample("sit", 1.6).sit, 1);
  assert.equal(sample("sleep", 1.9).eyeR, 0);
  assert.ok(sample("pretend", 1.9).eyeR > .8);
});

test("奶糖走跑期间支撑脚抵消路线位移，慢走持续有支撑，跑步出现腾空", () => {
  for (const period of [
    870,
    560
  ]) {
    let angle = 0;

    const model = animator();

    const input = {
      ...cat,
      pose: "run",
      gait: {
        period,
        phase: () => {
          return angle;
        },
        project: step => {
          return step;
        }
      }
    };

    let flight = 0;

    const contacts = new Map();

    for (let i = 0; i < 300; i++) {
      angle = i * Math.PI / 100;

      const frame = model.advance(input, period / 200_000);

      for (const foot of [
        "FR",
        "FL",
        "HR",
        "HL"
      ]) {
        if (frame[`ParamLift${foot}`] > 0 || frame.jump > 0) {
          contacts.delete(foot);
        } else {
          const x = frame[`ParamStep${foot}`] + 256 * .6 * i / 200;

          assert.ok(Math.abs((contacts.get(foot) ?? x) - x) < 1e-8);
          contacts.set(foot, x);
        }
      }

      flight += Number(contacts.size === 0);
    }

    assert.equal(flight > 0, period < 690);
  }
});

test("舔爪触嘴、洗脸够眉、后掌抓耳，起跳前蓄力，伸掌时触球", () => {
  for (const stage of [
    0,
    1,
    2
  ]) {
    const tempo = [
      1.13,
      1,
      .87
    ][stage];

    const shape = parts(sample("lick", 1.91 / tempo, stage), stage);

    const [
      x,
      y
    ] = shape.tongue.point(.5, 1);

    const [
      pawX,
      pawY
    ] = shape.FRPaw.point(profiles[stage].arm.toe, .45);

    assert.ok(Math.hypot(pawX - x, pawY - y) < 17 && y < pawY);
  }

  assert.ok(sample("lick", 1.91).tongue > .95);
  assert.ok(sample("wash", 2.05).paw > .99);
  assert.ok(sample("scratch", 1.73).scratch > .8);
  assert.equal(sample("pounce", .5).jump, 0);
  const hit = sample("pounce", .96);

  assert.ok(hit.jump > 15);
  const [
    x,
    y
  ] = parts(hit, 1).FRPaw.point(profiles[1].arm.toe, .45);

  assert.ok(Math.hypot(x - hit.ballX, y - hit.ballY) <= 13);
  assert.ok(sample("feed", .8).feed > .94);
  assert.equal(sample("feed", .8).food, 1);
  assert.ok(sample("yawn", 1.35).mouth > .98);
});

test("切换动作的第一帧保留上个姿势，收手后回到待机，悬停不丢失迈步位置", () => {
  const model = animator();

  const carry = {
    ...cat,
    gesture: "carry"
  };

  const lifted = model.advance(carry, 0);

  assert.equal(lifted.drag, 1);
  assert.deepEqual(model.advance(cat, 0), lifted);
  assert.equal(model.advance(cat, .45).drag, 0);
  const run = {
    ...cat,
    pose: "run"
  };

  model.advance(run, 0);
  const walking = model.advance(run, .37);

  assert.deepEqual(model.advance({
    ...cat,
    paused: true
  }, 2), walking);
  assert.notDeepEqual(model.advance(run, .15), walking);
});

test("奶糖追视时眼球先于头颈，左右镜像方向相反，控制面板能覆盖单独的关节", () => {
  const model = animator();

  model.advance(cat, 0);
  const gaze = {
    x: 1,
    y: 0,
    weight: 1
  };

  const right = model.advance({
    ...cat,
    gaze
  }, .06);

  assert.ok(right.gazeX > .5 && right.yaw < .25);
  const left = model.advance({
    ...cat,
    gaze,
    facing: "left"
  }, .5);

  assert.ok(left.gazeX < -.9 && left.yaw < -.8);
  const debug = model.advance({
    ...cat,
    catDebug: {
      head: -.45,
      eyes: .22,
      open: 0,
      mouth: .84,
      paw: .5,
      tail: 1
    }
  }, .15);

  assert.equal(debug.yaw, -.45);
  assert.equal(debug.gazeX, .22);
  assert.equal(debug.eyeL + debug.eyeR, 0);
  assert.equal(debug.mouth, .84);
  assert.equal(debug.paw, .5);
  assert.equal(debug.tail, 1);
});
