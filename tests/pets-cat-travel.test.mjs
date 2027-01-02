/** 验证奶糖的起停重心、足端速度、步相周期和实时掉头时的支撑顺序。 */
import assert from "node:assert/strict";
import test from "node:test";

import animator from "@/modules/pets/model/cat/animator";
import ambient from "@/modules/pets/model/cat/motion/ambient";
import rhythm from "@/modules/pets/model/cat/motion/rhythm";
import travel from "@/modules/pets/model/cat/motion/travel";
import turn from "@/modules/pets/model/cat/motion/turn";
import skeleton from "@/modules/pets/model/cat/rig/skeleton";
import solve from "@/modules/pets/model/cat/rig/solve";
import profiles from "@/modules/pets/model/cat/stages/profiles";

const feet = [
  "HR",
  "HL",
  "FR",
  "FL"
];

const desktop = {
  kind: "cat",
  pose: "run",
  scene: "desktop"
};

/**
 * 固定呼吸时钟，仅比较步态本身的关节轨迹。
 * @param stage 年龄阶段。
 * @param action 运动名称。
 * @param time 模型时钟中的秒数。
 * @returns 整套骨架参数。
 */
function motion(stage, action, time) {
  const frame = ambient(0, stage);

  if (action === "turn") {
    turn(frame, time);
  } else {
    travel(frame, {
      stage
    }, time, action);
  }

  return frame;
}

for (const stage of profiles.keys()) {
  test(`奶糖阶段 ${stage} 八种运动按周期接续，所有步态离地后都释放压力`, () => {
    for (const name of [
      "walk",
      "stroll",
      "stalk",
      "run",
      "trot",
      "start",
      "stop",
      "turn"
    ]) {
      const duration = name === "turn" ? 4.35 : (name === "start" || name === "stop" ? 4.8 : rhythm(name, stage, 0).timing.period);

      const first = motion(stage, name, 0);

      const last = motion(stage, name, duration - 1e-7);

      for (const [
        key,
        value
      ] of Object.entries(first)) {
        assert.ok(Math.abs(last[key] - value) < .001, `${name} ${key} 循环错位`);
      }

      for (let i = 0; i < 180; i++) {
        const frame = motion(stage, name, i * duration / 180);

        for (const id of feet) {
          if (frame[`ParamLift${id}`] > .00001) {
            assert.ok(frame[`ParamPressure${id}`] < 1e-8, `${name} ${id} 第 ${i} 帧悬空承重`);
          }
        }
      }
    }
  });

  test(`奶糖阶段 ${stage} 起步先压后腿、刹停先撑前掌，潜行时抬腕更轻`, () => {
    const load = motion(stage, "start", .31);

    const step = motion(stage, "start", .58);

    const brake = motion(stage, "stop", .94);

    const settled = motion(stage, "stop", 2.2);

    assert.ok(load.rear > load.front && load.shift < 0);
    assert.ok(step.shift > 0 && step.ParamLiftHR > step.ParamLiftFR);
    assert.ok(brake.front > brake.rear && brake.ParamPressureFR > .65);
    assert.equal(settled.walk + Math.abs(settled.shift), 0);

    /**
     * 取得完整一步中近侧前掌的最大抬升。
     * @param name 步态名称。
     * @returns 以画幅坐标计的离地高度。
     */
    function peak(name) {
      const duration = rhythm(name, stage, 0).timing.period;

      let height = 0;

      for (let i = 0; i < 60; i++) {
        height = Math.max(height, motion(stage, name, duration * i / 60).ParamLiftFR);
      }

      return height;
    }

    assert.ok(peak("stalk") < .9 * peak("walk"));
    assert.ok(peak("trot") < peak("run"));
    assert.equal(Math.abs(motion(stage, "turn", .12).yaw), 0);
    assert.ok(motion(stage, "turn", .12).gazeX < 0);
  });

  test(`奶糖阶段 ${stage} 跑步收腕到蹬地没有突然切换，纯纵向移动保留掌距`, () => {
    const moving = animator();

    const input = {
      ...desktop,
      stage,
      gait: {
        period: 650,
        phase: () => {
          return 0;
        },
        project: () => {
          return 0;
        }
      }
    };

    const upright = skeleton(moving.advance(input, 0), stage);

    assert.ok(solve(upright, "FL").end[0] - solve(upright, "FR").end[0] >= 30);
    assert.ok(solve(upright, "HL").end[0] - solve(upright, "HR").end[0] >= 30);
    let prior;

    let speed;

    for (let i = 0; i <= 120; i++) {
      const frame = motion(stage, "run", i / 120);

      const rig = skeleton(frame, stage);

      const y = feet.map(id => {
        return solve(rig, id).end[1] - frame.jump;
      });

      if (prior) {
        const delta = [];

        for (const [
          j,
          element
        ] of y.entries()) {
          delta.push(element - prior[j]);
          assert.ok(Math.abs(delta[j]) < 8 && (!speed || Math.abs(delta[j] - speed[j]) < 4));
        }

        speed = delta;
      }

      prior = y;
    }
  });

  test(`奶糖阶段 ${stage} 持续移动中掉头，近远掌高度相等时仍沿用先前的支撑脚`, () => {
    const driver = animator();

    let elapsed = 0;

    const right = {
      ...desktop,
      stage,
      facing: "right",
      gait: {
        period: 650,
        phase: () => {
          return 2 * Math.PI * (([
            17,
            23,
            25
          ][stage] / 36) + elapsed / .65);
        }
      }
    };

    driver.advance(right, 0);
    let previous;

    for (let i = 0; i <= 40; i++) {
      elapsed = i * .165 / 40;
      const frame = driver.advance({
        ...right,
        facing: "left"
      }, i ? .165 / 40 : 0);

      const [
        , y
      ] = solve(skeleton(frame, stage), "HL").end;

      assert.ok(Math.abs(y - (previous ?? y)) < 9);
      previous = y;
    }
  });
}
