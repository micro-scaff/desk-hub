import assert from "node:assert/strict";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";
import parts from "@/modules/pets/model/rig/parts";

import inspectControl from "./helpers/inspectControl.mjs";

const stages = [
  0,
  1,
  2
];

test("小蛇三阶段在游走、蜷卧及动作切换中尾根、腹部、颈根到头部完整相连", async () => {
  const {
    sample, transition, mask
  } = await inspectControl("snake");

  function connected(label) {
    const neck = mask("Base_Neck");

    const body = mask("Base_Body");

    assert.ok(mask("Base_Tail").intersection(body).size > 400, `${label} 尾根`);
    assert.ok(neck.intersection(body).size > 200, `${label} 颈根`);
    assert.ok(neck.intersection(mask("Base_Head")).size > 300, `${label} 头颈`);
  }

  for (const stage of stages) {
    for (let i = 0; i < 24; i++) {
      sample(stage, "run", i / 20);
      connected(`${stage} 游走 ${i}`);
    }

    for (const pose of [
      "idle",
      "feed",
      "pet",
      "play",
      "rest",
      "stretch"
    ]) {
      for (const delta of [
        .04,
        .09,
        .14,
        .22,
        .27,
        .32,
        .37,
        .4
      ]) {
        transition(stage, "run", pose, .34, delta);
        connected(`${stage} 收拢 ${pose} ${delta}`);
        transition(stage, pose, "run", .95, delta);
        connected(`${stage} 起身 ${pose} ${delta}`);
      }
    }
  }
});

test("游走时头颈贴地前探，鳞片间距稳定，蛇身弯曲随路程传到尾尖", () => {
  const stride = 256 * .6;

  for (const stage of stages) {
    const driver = actor();

    const distances = [];

    function frame(phase) {
      const motion = driver.advance({
        kind: "snake",
        scene: "desktop",
        pose: "run",
        stage,
        gait: {
          period: 960,
          phase: () => {
            return phase;
          }
        }
      }, 0);

      return parts("snake", motion, {});
    }

    // 在固定的地面横坐标取样，身体前进后，同一个弯应由更靠后的部位接续。
    function height(part, x) {
      let lo = 0;

      let hi = 120;

      for (let i = 0; i < 14; i++) {
        const mid = (lo + hi) / 2;

        if (part.point(mid, 0)[0] < x) {
          lo = mid;
        } else {
          hi = mid;
        }
      }

      return part.point(lo, 0)[1];
    }

    const heights = [];

    for (let i = 0; i < 48; i++) {
      const phase = 2 * Math.PI * i / 48;

      const pose = frame(phase);

      const [
        x,
        y
      ] = pose.Base_Head.point(0, 0);

      // 保留盘身时的头部大小，检查吻部前探和下巴离地范围，避免缩头换取爬行空间。
      assert.ok(x > 160 && y > 132);
      const [
        snout
      ] = pose.Snout.point(0, 0);

      const [
        , chin
      ] = pose.Base_Head.point(0, 55);

      assert.ok(snout > 196 && snout < 220);
      assert.ok(chin > 185 && chin < 215);
      assert.deepEqual(pose.Base_Neck.point(0, 0), [
        x,
        y
      ]);
      assert.ok(pose.Nose_Tongue.point(0, 30)[0] > x + 30);

      const body = pose.Base_Body;

      const [
        u,
        v
      ] = body.point(51, 0);

      const [
        a,
        b
      ] = body.point(62, 0);

      distances.push(Math.hypot(a - u, b - v));
      const bend = height(body, 110);

      heights.push(bend);
      const next = frame(phase + Math.PI);

      assert.ok(Math.abs(height(next.Base_Tail, 110 - stride / 2) - bend) < 1);
    }

    assert.ok(Math.max(...heights) - Math.min(...heights) > 30);
    assert.ok(Math.max(...distances) / Math.min(...distances) < 1.07);
  }
});

test("蛇信碰到风车后收回，叼蛋离地再吞下，食物与风车均不遮眼睛", async () => {
  const {
    sample, mask
  } = await inspectControl("snake");

  for (const stage of stages) {
    for (const time of [
      .1,
      .45,
      .5,
      .55,
      .95
    ]) {
      sample(stage, "play", time);
      const blade = mask("Pinwheel");

      assert.equal(blade.isDisjointFrom(mask("Nose_Tongue")), time < .4 || time > .6);
      assert.ok(blade.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));
    }

    sample(stage, "feed", .3);
    assert.ok(mask("Treat").size > 500);
    assert.ok(mask("Treat").isDisjointFrom(mask("Mouth")));
    sample(stage, "feed", .93);
    const low = Math.max(...mask("Treat"));

    sample(stage, "feed", 1.42);
    const lifted = mask("Treat");

    assert.ok(low - Math.max(...lifted) > 256 * 30);
    assert.ok(lifted.intersection(mask("Mouth")).size > 200);
    assert.ok(lifted.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));
    sample(stage, "feed", 2);
    assert.equal(mask("Treat").size, 0);
  }
});

test("蛇身按桌面路线传播行波，抚摸或停顿不引入额外步相，风车退出时不倒转", () => {
  let phase = 0;

  const input = {
    kind: "snake",
    scene: "desktop",
    pose: "run",
    stage: 0,
    gait: {
      period: 720,
      phase: () => {
        return phase;
      }
    }
  };

  const {
    advance
  } = actor();

  const first = advance(input, 0);

  assert.equal(first.ParamWaveSin, 0);
  phase = Math.PI / 2;
  const moved = advance(input, .015);

  assert.equal(moved.ParamWaveSin, 1);
  assert.equal(advance({
    ...input,
    petting: true
  }, .2).ParamWaveSin, 1);
  phase = Math.PI;
  assert.equal(advance({
    ...input,
    petting: true,
    paused: true
  }, .34).ParamWaveSin, 1);
  const play = {
    ...input,
    pose: "play"
  };

  advance(play, .25);
  const spin = advance(play, 1.4).ParamSpin;

  assert.ok(spin > 360);
  assert.equal(advance(input, .05).ParamSpin, spin);
});
