/** 核对 Pixi 网格收到的关节参数及其与桌面位移时钟的配合。 */
import assert from "node:assert/strict";
import test from "node:test";

import previewPoses from "@/modules/pets/animation/previewPoses";
import actor from "@/modules/pets/pixi/motion/actor";

const cat = {
  kind: "cat",
  stage: 0,
  pose: "idle",
  scene: "desktop"
};

const dog = {
  ...cat,
  kind: "dog"
};

function sample(pose, seconds, pet = cat) {
  const {
    advance
  } = actor();

  const input = {
    ...pet,
    pose
  };

  advance(input, 0);

  return advance(input, seconds);
}

test("七种动作都有动态姿态，减少动态后各年龄采用可复现的静态帧", () => {
  for (const pet of [
    cat,
    dog
  ]) {
    for (const pose of previewPoses) {
      const {
        advance
      } = actor();

      const input = {
        ...pet,
        pose
      };

      const initial = advance(input, 0);

      const moving = advance(input, 0.37);

      assert.notDeepEqual(moving, initial);
      assert.ok(Object.values(moving).every(value => {
        return Number.isFinite(value);
      }));
      const still = {
        ...input,
        reduced: true
      };

      assert.deepEqual(advance(still, 2), initial);

      for (const stage of [
        1,
        2
      ]) {
        const next = advance({
          ...still,
          stage
        }, 0);

        assert.equal(next.ParamHeadScale, initial.ParamHeadScale - stage * 0.035);
        assert.equal(next.ParamGrow, stage / 2);
        assert.equal(next.ParamSpring, 0);
        assert.equal(next.ParamTailLag, 0);
      }
    }
  }
});

function checkRoute(pet, period) {
  let turns = 0;

  const gait = {
    period,
    phase: () => {
      return turns * 2 * Math.PI;
    }
  };

  const input = {
    ...pet,
    pose: "run",
    gait
  };

  const {
    advance
  } = actor();

  const anchor = {};

  const gap = pet.kind === "cat" ? 101 : 99;

  for (let i = 0; i <= 180; i++) {
    turns = i / 180;

    // 故意让渲染帧间隔和路线时钟脱钩，模拟低帧率及丢帧。
    const p = advance(input, i % 2 ? 0.08 : 0.03);

    for (const side of [
      "L",
      "R"
    ]) {
      assert.ok(gap + p[`ParamStepF${side}`] - p[`ParamStepH${side}`] >= 30);
      assert.ok(Math.abs(p[`ParamShoulder${side}`]) <= 1);

      for (const end of [
        "F",
        "H"
      ]) {
        const foot = end + side;

        const pressure = p[`ParamPressure${foot}`];

        if (p[`ParamLift${foot}`] > 0) {
          anchor[foot] = undefined;
          assert.ok(pressure < 1e-8);
        } else {
          const x = 256 * 0.6 * turns + p[`ParamStep${foot}`];

          anchor[foot] ??= x;
          assert.ok(Math.abs(x - anchor[foot]) < 1e-8);
          assert.ok(pressure >= 0 && pressure <= 1);
          assert.equal(p[`ParamTilt${foot}`], 0);
        }
      }
    }
  }
}

test("猫狗在慢走、小跑及中间步频保持脚距，着地脚抵消桌面位移", () => {
  for (const pet of [
    cat,
    dog
  ]) {
    for (let period = 320; period <= 960; period += 10) {
      checkRoute(pet, period);
    }
  }

  const walk = sample("run", 0);

  const trot = sample("run", 0, dog);

  assert.ok(walk.ParamLiftFL > 0 && walk.ParamPressureFR > 0);
  assert.equal(walk.ParamLiftHR, 0);
  assert.ok(trot.ParamLiftHR > 0 && trot.ParamLiftFL > walk.ParamLiftFL);
  assert.ok(trot.ParamTongue > 0 && walk.ParamTongue === 0);
});

test("悬停保留跨步及耳尾惯性，恢复时继续同一路线，收脚过程中也可改做其他动作", () => {
  for (const pet of [
    cat,
    dog
  ]) {
    let phase = 0;

    const gait = {
      period: 630,
      phase: () => {
        return phase;
      }
    };

    const run = {
      ...pet,
      pose: "run",
      gait
    };

    const {
      advance
    } = actor();

    advance(run, 0);
    phase = 1.2;
    const frame = advance(run, 0.04);

    assert.notEqual(frame.ParamSpring, 0);
    assert.notEqual(frame.ParamTailLag, 0);
    assert.deepEqual(advance({
      ...pet,
      paused: true,
      gait
    }, 1), frame);
    assert.deepEqual(advance(run, 0), frame);
    const braking = advance(pet, 0.08);

    assert.ok(braking.ParamRun > 0 && braking.ParamRun < 1 && braking.ParamLiftHR > 0);
    const rest = {
      ...pet,
      pose: "rest"
    };

    const changed = advance(rest, 0);

    assert.equal(changed.ParamHeadX, braking.ParamHeadX);
    assert.equal(changed.ParamLiftHR, braking.ParamLiftHR);
    assert.equal(advance(rest, 0.3).ParamRest, 1);
  }
});

test("视线先于头部转动，抚摸时轻蹭，叠加抚摸不打断伸舌和吞咽", () => {
  const look = sample("idle", 1.34);

  assert.ok(look.ParamEyeBallX > 0 && look.ParamHeadX === 0);
  const blink = sample("idle", 3.73);

  assert.notEqual(blink.ParamEyeLOpen, blink.ParamEyeROpen);
  assert.ok(sample("pet", 0.15).ParamAngleZ > 0 && sample("pet", 0.7).ParamAngleZ < 0);
  const {
    advance
  } = actor();

  const feed = {
    ...dog,
    pose: "feed"
  };

  advance(feed, 0);
  const lap = advance({
    ...feed,
    petting: true
  }, 0.8);

  assert.equal(lap.ParamTongue, 1);
  assert.equal(lap.ParamEyeLOpen, 0);
  assert.equal(lap.ParamBlush, 1);
  const swallow = advance(feed, 1.6);

  assert.equal(swallow.ParamTongue, 0);
  assert.equal(swallow.ParamBlush, 0);
  assert.ok(swallow.ParamHeadY < lap.ParamHeadY);
});

test("玩耍蓄力后腾空伸爪拨球，落地后球再反弹；侧卧交替翻身，伸展时前爪前推", () => {
  assert.ok(sample("play", 0.15).ParamBob > 8);
  const hit = sample("play", 0.42);

  assert.ok(hit.ParamJump < -12 && hit.ParamLiftFR > 38 && hit.ParamBallY > 0.8);
  assert.ok(sample("play", 0.73).ParamBob > 6);
  assert.ok(sample("play", 0.92).ParamBallY < 1e-8);
  assert.equal(sample("rest", 4).ParamRoll, 1);
  assert.equal(sample("rest", 16).ParamRoll, -1);
  assert.ok(sample("stretch", 1.5).ParamStepFR > sample("stretch", 0).ParamStepFR);
});

test("同屏待机时小狗侧耳收舌，猫咪慢眨眼，两者喂食时合眼再睁开", () => {
  const listen = sample("idle", 2.3, dog);

  assert.equal(listen.ParamTongue, 0);
  assert.ok(listen.ParamAngleZ > 7 && listen.ParamEarR > listen.ParamEarL);
  assert.ok(sample("idle", 4, dog).ParamTongue > 0);
  assert.equal(sample("idle", 7.21, cat).ParamEyeLOpen, 0);
  assert.equal(sample("idle", 7.21, dog).ParamEyeLOpen, 1);

  for (const pet of [
    cat,
    dog
  ]) {
    const lick = sample("feed", 0.8, pet);

    const raised = sample("feed", 1.2, pet);

    assert.equal(lick.ParamEyeLOpen + lick.ParamEyeROpen, 0);
    assert.ok(raised.ParamHeadY < lick.ParamHeadY);
    assert.equal(raised.ParamEyeLOpen + raised.ParamEyeROpen, 2);
  }
});

test("玩耍中断时小球停在末帧位置淡出", () => {
  const {
    advance
  } = actor();

  const play = {
    ...cat,
    pose: "play"
  };

  advance(play, 0);
  const hit = advance(play, 0.42);

  const fade = advance(cat, 0.08);

  assert.ok(fade.ParamPlay > 0 && fade.ParamPlay < 1);
  assert.equal(fade.ParamBallX, hit.ParamBallX);
  assert.equal(fade.ParamBallY, hit.ParamBallY);
  assert.equal(advance(cat, 0.2).ParamPlay, 0);
});
