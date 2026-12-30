/**
 * 核对 Pixi 网格收到的关节参数及其与桌面位移时钟的配合。
 */
import assert from "node:assert/strict";
import test from "node:test";

import previewPoses from "@/modules/pets/animation/previewPoses";
import actor from "@/modules/pets/animation/actor";
import kinds from "@/modules/pets/species/kinds";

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
  for (const kind of kinds) {
    const pet = {
      ...cat,
      kind
    };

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

for (const pose of [
  "run",
  "feed",
  "play"
]) {
  test(`${pose} 所有物种的头、口、躯干和四肢轨迹各不相同`, () => {
    const paths = new Map();

    for (const kind of kinds) {

      // 忽略外观和道具。只换食物、玩具或模型大小时仍应能识别出重复动作。
      const frames = Array.from({
        length: 24
      }, (_value, index) => {
        const p = sample(pose, index / 12, {
          ...cat,
          kind
        });

        return [
          p.ParamHeadX,
          p.ParamHeadY,
          p.ParamAngleZ,
          p.ParamMouthOpenY,
          p.ParamTongue,
          p.ParamBob,
          p.ParamJump,
          p.ParamLiftFL,
          p.ParamStepFR,
          p.ParamWing
        ].map(value => {
          return Math.round((value ?? 0) * 10);
        });
      });

      const path = JSON.stringify(frames);

      assert.ok(!paths.has(path), `${kind} 与 ${paths.get(path)} 的关节动作相同`);
      paths.set(path, kind);
    }
  });
}

test("同屏进食时狗狗抬头偏向两侧嚼粮，蜜袋鼯比猫咪多舔一口，鹦鹉已经再次俯冲啄食", () => {
  const left = sample("feed", .4, dog);

  const right = sample("feed", 1.2, dog);

  assert.ok(left.ParamHeadX - right.ParamHeadX > 15);
  assert.ok(left.ParamHeadY < sample("feed", .4).ParamHeadY - 8);
  assert.equal(sample("feed", .4).ParamTongue, 0);
  assert.equal(sample("feed", .4, {
    ...cat,
    kind: "sugar-glider"
  }).ParamTongue, 1);
  assert.ok(sample("feed", .55, {
    ...cat,
    kind: "parrot"
  }).ParamMouthOpenY > .9);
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

test("短步始终有脚落地，跳步有腾空段，龟爬每次只抬一只脚", () => {
  for (const kind of [
    "rabbit",
    "chinchilla",
    "hamster",
    "guinea-pig",
    "turtle"
  ]) {
    const airborne = kind === "rabbit" || kind === "chinchilla";

    const raised = new Set();

    for (let i = 0; i < 120; i++) {
      const frame = sample("run", i / 60, {
        ...cat,
        kind
      });

      const lifted = [
        "FL",
        "FR",
        "HL",
        "HR"
      ].filter(id => {
        return frame[`ParamLift${id}`] > 0.01;
      });

      raised.add(lifted.length);

      if (frame.ParamJump < -10) {
        assert.equal(lifted.length, 4);
      }
    }

    assert.equal(raised.has(4), airborne, kind);
    const maximum = airborne ? 4 : 2;

    assert.equal(Math.max(...raised), kind === "turtle" ? 1 : maximum, kind);
  }
});

test("鹦鹉拍翼跟随路线，悬停时保持翼尖和尾羽的位置", () => {
  let phase = 0;

  const flight = {
    ...cat,
    kind: "parrot",
    pose: "run",
    gait: {
      period: 920,
      phase: () => {
        return phase;
      }
    }
  };

  const driver = actor();

  const up = driver.advance(flight, 0);

  const fixed = driver.advance(flight, 1);

  assert.equal(up.ParamWing, fixed.ParamWing);
  assert.equal(up.ParamJump, fixed.ParamJump);
  phase = Math.PI / 1.36;
  assert.deepEqual(driver.advance({
    ...flight,
    paused: true
  }, 0.25), fixed);

  const down = driver.advance(flight, 0.05);

  assert.ok(up.ParamWing > down.ParamWing + 100);
  assert.notEqual(up.ParamTail, down.ParamTail);
});

test("仓鼠进食鼓腮，豚鼠玩耍跳起扭身，小龟睡觉时缩头闭眼", () => {
  const hamster = {
    ...cat,
    kind: "hamster"
  };

  assert.ok(sample("feed", 0.15, hamster).ParamPuff > sample("feed", 2.45, hamster).ParamPuff);
  const pig = sample("play", 0.42, {
    ...cat,
    kind: "guinea-pig"
  });

  assert.ok(pig.ParamJump < -20 && pig.ParamAngleZ > 7);
  const turtle = sample("rest", 2, {
    ...cat,
    kind: "turtle"
  });

  assert.ok(turtle.ParamHeadScale < 0.6 && turtle.ParamHeadY > 60);
  assert.equal(turtle.ParamEyeLOpen + turtle.ParamEyeROpen, 0);
});
