/**
 * 检查卡通宠物的步态、落脚以及动作之间的衔接。
 */
import assert from "node:assert/strict";
import test from "node:test";

import walkCycle from "@/modules/pets/renderer/avatar/walkCycle";
import poseFrame from "@/modules/pets/renderer/avatar/poseFrame";

function gait(turns, period) {
  return walkCycle(poseFrame("run", 0, undefined, 1, turns * 2 * Math.PI, false, period));
}

test("中间步速同样保持均匀的四拍或两拍，换脚间隔不会忽长忽短", () => {
  for (let period = 400; period <= 960; period += 10) {
    const cycle = gait(0, period);

    const diagonal = cycle.step(false, false).lift;

    assert.ok(diagonal === 0 || diagonal === 1, period);
    assert.equal(gait(.25, period).step(false, false).lift, 1 - diagonal);
  }
});

test("慢走四拍依次抬脚，小跑两拍对角同步", () => {
  const feet = [
    [
      true,
      true
    ],
    [
      false,
      false
    ],
    [
      true,
      false
    ],
    [
      false,
      true
    ]
  ];

  for (const [
    index,
    pair
  ] of feet.entries()) {
    const slow = gait(index / 4, 960);

    assert.ok(slow.step(...pair).lift > 0.99);
    assert.equal(feet.filter(foot => {
      return slow.step(...foot).lift > 0.01;
    }).length, 1);
  }

  const fast = gait(0, 410);

  assert.equal(fast.step(true, true).lift, 1);
  assert.equal(fast.step(false, false).lift, 1);
  assert.equal(fast.step(false, true).lift, 0);
  assert.equal(fast.step(true, false).lift, 0);
});

function checkFoot(period, fore, near) {
  let anchor;

  let previous;

  let planted = 0;

  for (let i = 0; i <= 400; i++) {
    const turns = i / 200;

    const step = gait(turns, period).step(fore, near);

    if (previous) {
      assert.ok(Math.abs(step.distance - previous.distance) < 2);
      assert.ok(Math.abs(step.lift - previous.lift) < 0.04);
    }

    previous = step;

    if (step.lift > 0) {
      anchor = undefined;

      continue;
    }

    const world = 256 * 0.6 * turns + step.distance;

    anchor ??= world;
    assert.ok(Math.abs(world - anchor) < 1e-8);
    assert.equal(step.tilt, 0);
    planted++;
  }

  assert.ok(planted >= 198 && planted <= 225);
}

test("各步频支撑脚抵消桌面位移，脚掌只在离地后摆动，跨周期无突跳", () => {
  for (const period of [
    320,
    650,
    960
  ]) {
    for (const fore of [
      false,
      true
    ]) {
      for (const near of [
        false,
        true
      ]) {
        checkFoot(period, fore, near);
      }
    }
  }
});

test("停步沿用路线末帧的腿部方向，待机视线不会带进休息", () => {
  const run = poseFrame("run", 18, undefined, 1, 2.3, false, 960);

  const stop = poseFrame("idle", 18.05, run, 0.05);

  assert.ok(stop.run > 0 && stop.run < 1);
  assert.equal(stop.period, 960);
  assert.ok(Math.abs(stop.stride / stop.run - run.stride) < 1e-8);
  assert.ok(Math.abs(stop.swing / stop.run - run.swing) < 1e-8);
  assert.equal(poseFrame("idle", 0).gaze, 0);
  assert.ok(poseFrame("idle", 1.6).gaze > 0);
  assert.ok(poseFrame("idle", 6).gaze < 0);
  assert.equal(poseFrame("rest", 6).gaze, 0);
});

test("玩耍从蓄力开始，腾空拨球后落地缓冲，切换动作时保留最后球位", () => {
  const start = poseFrame("play", 17.5, poseFrame("idle", 17.4));

  assert.equal(start.hop, 0);
  assert.ok(poseFrame("play", 17.65, start).crouch > 0.95);
  assert.ok(poseFrame("play", 17.94, start).hop > 0.99);
  const landed = poseFrame("play", 18.23, start);

  assert.equal(landed.hop, 0);
  assert.ok(landed.crouch > 0.7);
  assert.equal(poseFrame("idle", 18.27, landed, 0.04).bat, landed.bat);
});
