/**
 * 核对 Pixi 网格收到的关节参数及其与桌面位移时钟的配合。
 */
import assert from "node:assert/strict";
import test from "node:test";

import previewPoses from "@/modules/pets/animation/previewPoses";
import createAnimator from "@/modules/pets/animation/createAnimator";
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

/**
 * 使用与绘制入口相同的动作工厂推进一段动作。
 * @param pose 预览姿态。
 * @param seconds 动作内时间。
 * @param pet 角色与视图参数。
 * @returns 指定时刻的关节值。
 */
function sample(pose, seconds, pet = cat) {
  const {
    advance
  } = createAnimator(pet.kind);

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
      } = createAnimator(pet.kind);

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

      const poster = advance(still, 2);

      assert.deepEqual(advance(still, 3), poster);

      if (kind !== "cat") {
        assert.deepEqual(poster, initial);
      }

      for (const stage of [
        1,
        2
      ]) {
        const next = advance({
          ...still,
          stage
        }, 0);

        if (kind === "cat") {
          assert.deepEqual(next, createAnimator(kind).advance({
            ...still,
            stage
          }, 0));
        } else {
          assert.equal(next.ParamHeadScale, initial.ParamHeadScale - stage * 0.035);
          assert.equal(next.ParamGrow, stage / 2);
          assert.equal(next.ParamSpring, 0);
          assert.equal(next.ParamTailLag, 0);
        }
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
          p.ParamHeadX ?? p.headX,
          p.ParamHeadY ?? p.headY,
          p.ParamAngleZ ?? p.tilt,
          p.ParamMouthOpenY ?? p.mouth,
          p.ParamTongue ?? p.tongue,
          p.ParamBob ?? p.bob,
          p.ParamJump ?? p.jump,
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
  assert.ok(left.ParamHeadY < sample("feed", .8, dog).ParamHeadY - 8);
  assert.equal(sample("feed", .4).tongue, 0);
  assert.ok(sample("feed", .7).tongue > .9);
  assert.equal(sample("feed", .4, {
    ...cat,
    kind: "sugar-glider"
  }).ParamTongue, 1);
  assert.ok(sample("feed", .55, {
    ...cat,
    kind: "parrot"
  }).ParamMouthOpenY > .9);
});

/**
 * 模拟低帧率的桌面位移，沿四足实际支撑期验证落脚位置。
 * @param pet 角色参数。
 * @param period 行进周期，单位毫秒。
 * @returns {void} 无返回值。
 */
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
  } = createAnimator(pet.kind);

  const anchor = {};

  const independent = pet.kind === "cat";

  for (let i = 0; i <= 180; i++) {
    turns = i / 180;

    // 故意让渲染帧间隔和路线时钟脱钩，模拟低帧率及丢帧。
    const p = advance(input, i % 2 ? 0.08 : 0.03);

    for (const side of [
      "L",
      "R"
    ]) {
      const gap = independent ? (side === "R" ? 81 : 77) : 99;

      const drive = p[`Param${independent ? "DriveF" : "Shoulder"}${side}`];

      assert.ok(gap + p[`ParamStepF${side}`] - p[`ParamStepH${side}`] >= (independent ? 15 : 30), `${pet.kind} ${side} ${period}`);
      assert.ok(Math.abs(drive) <= 1);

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

  const walk = sample("run", 0, {
    ...cat,
    catAction: "walk"
  });

  const trot = sample("run", 0, dog);

  assert.ok(walk.walk && !walk.sprint && walk.ParamLiftFR > 0);
  assert.equal(walk.ParamLiftHR, 0);
  assert.ok(trot.ParamLiftHR > 0 && trot.ParamLiftFL > 0);
  assert.ok(trot.ParamTongue > 0 && walk.tongue === 0);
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
    } = createAnimator(pet.kind);

    advance(run, 0);
    phase = 1.2;
    const frame = advance(run, 0.04);

    assert.notEqual(frame.ParamSpring ?? frame.earL, 0);
    assert.notEqual(frame.ParamTailLag ?? frame.tip, 0);
    assert.deepEqual(advance({
      ...pet,
      paused: true,
      gait
    }, 1), frame);
    assert.deepEqual(advance(run, 0), frame);
    const braking = advance(pet, 0.08);

    const runWeight = braking.ParamRun ?? braking.walk;

    assert.ok(runWeight > 0 && runWeight < 1);
    assert.ok(Math.max(braking.ParamLiftHR, braking.ParamLiftHL) > 0);
    const rest = {
      ...pet,
      pose: "rest"
    };

    const changed = advance(rest, 0);

    assert.equal(changed.ParamHeadX ?? changed.headX, braking.ParamHeadX ?? braking.headX);
    assert.equal(changed.ParamLiftHR, braking.ParamLiftHR);
    const asleep = advance(rest, .41);

    assert.equal(asleep.ParamRest ?? asleep.lie, 1);
  }
});

test("视线先于头部转动，抚摸时轻蹭，叠加抚摸不打断伸舌和吞咽", () => {
  const look = sample("idle", .48);

  assert.ok(look.gazeX > 0 && look.yaw === 0);
  const blink = sample("idle", 1.66);

  assert.notEqual(blink.eyeL, blink.eyeR);
  assert.ok(sample("pet", .15).tilt * sample("pet", .92).tilt < 0);
  const {
    advance
  } = createAnimator(dog.kind);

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

test("猫咪扑球有蓄力、腾空和回弹，翻滚经过仰卧，伸展时前爪前推", () => {
  const junior = {
    ...cat,
    stage: 1
  };

  assert.ok(sample("play", .53, junior).bob > 6);
  const hit = sample("play", .97, junior);

  assert.ok(hit.jump > 15 && hit.ParamStepFR > 40 && hit.ballY < 215);
  assert.ok(sample("play", 1.3, junior).bob > 4);
  assert.ok(sample("play", 1.88, junior).ballY > 220);
  const roll = sample("idle", 1.61, {
    ...junior,
    catAction: "roll"
  });

  assert.ok(Math.abs(roll.roll - .5) < .02);
  assert.ok(sample("stretch", 1.5).ParamStepFR > sample("stretch", 0).ParamStepFR);
});

test("狗狗侧耳收舌，猫咪慢眨眼，进食时各自完成舔食和吞咽", () => {
  const listen = sample("idle", 2.3, dog);

  assert.equal(listen.ParamTongue, 0);
  assert.ok(listen.ParamAngleZ > 7 && listen.ParamEarR > listen.ParamEarL);
  assert.ok(sample("idle", 4, dog).ParamTongue > 0);
  assert.equal(sample("idle", 1.72).eyeL, 0);
  assert.equal(sample("idle", 7.21, dog).ParamEyeLOpen, 1);
  const lick = sample("feed", .8, dog);

  const raised = sample("feed", 1.2, dog);

  assert.equal(lick.ParamEyeLOpen + lick.ParamEyeROpen, 0);
  assert.ok(raised.ParamHeadY < lick.ParamHeadY);
  assert.equal(raised.ParamEyeLOpen + raised.ParamEyeROpen, 2);
  const swallow = sample("feed", 2.55);

  assert.ok(swallow.eyeL < .2 && swallow.eyeR < .2 && swallow.swallow > .9);
  assert.equal(sample("feed", 3.1).eyeL, 1);
});

test("玩耍中断时小球停在末帧位置淡出", () => {
  const {
    advance
  } = createAnimator(cat.kind);

  const play = {
    ...cat,
    pose: "play"
  };

  advance(play, 0);
  const hit = advance(play, 0.42);

  const fade = advance(cat, 0.08);

  assert.ok(fade.ball > 0 && fade.ball < 1);
  assert.equal(fade.ballX, hit.ballX);
  assert.equal(fade.ballY, hit.ballY);
  assert.equal(advance(cat, .4).ball, 0);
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

  const driver = createAnimator("parrot");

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
