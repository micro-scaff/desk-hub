/** 在实际掌心而非动作输入上，检查奶糖三种体型的接触和关节投影。 */
import assert from "node:assert/strict";
import test from "node:test";

import animator from "@/modules/pets/model/cat/animator";
import rhythm from "@/modules/pets/model/cat/motion/rhythm";
import parts from "@/modules/pets/model/cat/parts";
import skeleton from "@/modules/pets/model/cat/rig/skeleton";
import solve from "@/modules/pets/model/cat/rig/solve";
import profiles from "@/modules/pets/model/cat/stages/profiles";

const pet = {
  kind: "cat",
  stage: 1,
  scene: "desktop",
  pose: "run"
};

const feet = [
  "HR",
  "FR",
  "HL",
  "FL"
];

/**
 * 按路线走过的实际距离确定步相，帧间时间有意设为不同的常数。
 * @param stage 年龄。
 * @param catAction 步态名称。
 * @param cycle 行进的完整周期数。
 * @returns 当前步相的数字关节以及角色行进的距离。
 */
function pose(stage, catAction, cycle) {
  const actor = animator();

  const {
    stride
  } = rhythm(catAction, stage, 0);

  const distance = stride * cycle;

  const frame = actor.advance({
    ...pet,
    stage,
    catAction,
    gait: {
      period: 710,
      phase: () => {
        return 2 * Math.PI * distance / (256 * .6);
      }
    }
  }, .033);

  return {
    frame,
    distance
  };
}

test("慢走、常步与潜行按同侧落点交接，后掌走入前掌留下的脚印", () => {
  for (const stage of [
    0,
    1,
    2
  ]) {
    for (const name of [
      "walk",
      "stroll",
      "stalk"
    ]) {
      const {
        landing
      } = rhythm(name, stage, 0);

      assert.ok(landing.HR < landing.FR && landing.FR < landing.HL && landing.HL < landing.FL);
      const locations = {};

      for (const foot of feet) {
        const cycle = landing[foot] + (foot[0] === "H" ? 1 : 0) + .013;

        const {
          frame, distance
        } = pose(stage, name, cycle);

        const paw = parts(frame, stage)[`${foot}Paw`];

        const joint = foot[0] === "F" ? profiles[stage].arm : profiles[stage].haunch;

        const [
          x
        ] = paw.point(joint.toe, (joint.sole - .8) / .2);

        locations[foot] = x + distance;
      }

      assert.ok(Math.abs(locations.FR - locations.HR) < .01);
      assert.ok(Math.abs(locations.FL - locations.HL) < .01);
    }
  }
});

/**
 * 对一帧中的四条腿分别验证关节方向、角度和脚掌世界坐标。
 * @param rig 本帧的骨架姿态。
 * @param distance 路线当前行进距离。
 * @param locked 上一帧接触地面的足掌坐标。
 * @returns {void} 无返回值。
 */
function checkContacts(rig, distance, locked) {
  for (const foot of feet) {
    const chain = solve(rig, foot);

    const front = foot[0] === "F";

    assert.ok(front ? chain.bend >= .14 && chain.bend <= 2.28 : chain.bend <= -.23 && chain.bend >= -2.37);
    assert.ok(chain.hock >= -1.15 && chain.hock <= 1.3);

    if (chain.lift > 1e-8 || rig.p.jump > 0) {
      locked.delete(foot);
    } else {
      const x = chain.end[0] + distance;

      assert.ok(Math.abs(x - (locked.get(foot) ?? x)) < 1e-7);
      assert.ok(Math.abs(chain.end[1] - chain.ground) < 1e-7);
      locked.set(foot, x);
    }
  }
}

test("四足支撑期在桌面坐标中静止，前肘、膝关节和腕跗不反折", () => {
  for (const stage of [
    0,
    1,
    2
  ]) {
    for (const name of [
      "walk",
      "stroll",
      "trot",
      "stalk",
      "run"
    ]) {
      const locked = new Map();

      for (let i = 0; i <= 100; i++) {
        const {
          frame, distance
        } = pose(stage, name, i / 100);

        const rig = skeleton(frame, stage);

        checkContacts(rig, distance, locked);
      }
    }
  }
});

test("小跑交替使用对角支撑，奔跑前后肢接力并经过收腹和舒展两段腾空", () => {
  const trot = pose(1, "trot", .18).frame;

  assert.ok(trot.ParamPressureHR > 0 && trot.ParamPressureFL > 0);
  assert.ok(trot.ParamLiftHL > 0 && trot.ParamLiftFR > 0);
  const push = pose(1, "run", .15).frame;

  const brake = pose(1, "run", .65).frame;

  assert.ok(push.ParamPressureHR > 0 && push.ParamPressureHL > 0);
  assert.ok(brake.ParamPressureFR > 0 && brake.ParamPressureFL > 0);
  const spread = pose(1, "run", .421).frame;

  const tuck = pose(1, "run", .92).frame;

  assert.ok(spread.jump > 0 && tuck.jump > 0);
  assert.ok(spread.spine < -.8 && tuck.spine > .8);
  assert.ok(spread.ParamStepFR - spread.ParamStepHR > 70);
  assert.ok(tuck.ParamStepFR < tuck.ParamStepHR);
});

test("实际路线换向时先经过正面，接着落脚，不打断身体时钟", () => {
  const actor = animator();

  const right = {
    ...pet,
    facing: "right"
  };

  const left = {
    ...pet,
    facing: "left"
  };

  actor.advance(right, 0);
  assert.equal(actor.advance(left, 0).turn, 1);
  const middle = actor.advance(left, .0825);

  assert.equal(middle.turn, .5);
  assert.ok(middle.ParamLiftFR > 0);
  assert.equal(actor.advance(left, .09).turn, 0);
});

test("进食先伸舌再吞咽，抚摸不中断，哈欠和喵叫用不同口型", () => {
  const actor = animator();

  const meal = {
    ...pet,
    pose: "feed"
  };

  actor.advance(meal, 0);
  const tongue = actor.advance(meal, .8);

  const swallow = actor.advance({
    ...meal,
    petting: true
  }, 2.06);

  assert.equal(tongue.tongue, 1);
  assert.equal(tongue.swallow, 0);
  assert.equal(swallow.tongue, 0);
  assert.equal(swallow.swallow, 1);
  const meow = actor.advance({
    ...pet,
    pose: "idle",
    catAction: "meow",
    reduced: true
  }, 0);

  const yawn = actor.advance({
    ...pet,
    pose: "idle",
    catAction: "yawn",
    reduced: true
  }, 0);

  assert.ok(meow.meow > 0 && meow.yawn === 0);
  assert.ok(yawn.meow === 0 && yawn.yawn > 0);
  assert.ok(meow.mouth < yawn.mouth);
});

/**
 * 在实际掌心比较四掌的间距，按趾面实际宽高比处理纵向错位。
 * @param frame 当前步态的参数。
 * @param stage 当前年龄。
 * @param label 带有阶段和步相的断言信息。
 * @returns {void} 无返回值。
 */
function checkClearance(frame, stage, label) {
  const model = parts(frame, stage);

  const palms = feet.map(id => {
    const joint = id.startsWith("F") ? profiles[stage].arm : profiles[stage].haunch;

    return model[`${id}Paw`].point(joint.toe, .45);
  });

  const center = Math.abs(frame.turn - .5) < 1e-8;

  if (center) {
    for (const [
      hind,
      front
    ] of [
        [
          0,
          1
        ],
        [
          2,
          3
        ]
      ]) {
      assert.ok(Math.abs(palms[hind][0] - 128) > Math.abs(palms[front][0] - 128));
      assert.ok(palms[hind][1] < palms[front][1] - 15);
    }
  }

  for (let i = 0; i < palms.length; i++) {
    for (let j = i + 1; j < palms.length; j++) {
      const dx = palms[i][0] - palms[j][0];

      const dy = palms[i][1] - palms[j][1];

      const distance = Math.hypot(dx, dy * 1.4);

      const limit = center ? 31 : 15;

      assert.ok(distance >= limit, `${label} ${feet[i]} 与 ${feet[j]} 掌心重合，间距 ${distance}`);
    }
  }
}

test("四足在起落和腾空期间分开，正面转身的后掌始终处于前掌外侧", () => {
  for (const stage of [
    0,
    1,
    2
  ]) {
    for (const name of [
      "walk",
      "stroll",
      "stalk",
      "trot",
      "run"
    ]) {
      for (let i = 0; i < 96; i++) {
        checkClearance(pose(stage, name, i / 96).frame, stage, `${stage} ${name} 第 ${i} 帧`);
      }
    }

    const actor = animator();

    const input = {
      ...pet,
      stage,
      catAction: "turn"
    };

    actor.advance(input, 0);

    for (let i = 0; i < 100; i++) {
      const frame = actor.advance(input, .0435 / profiles[stage].tempo);

      checkClearance(frame, stage, `${stage} 转身第 ${i} 帧`);
    }
  }
});

test("三种速度的桌面掉头可从不同支撑脚过渡到正面，再镜像落地", () => {
  for (const stage of [
    0,
    1,
    2
  ]) {
    for (const period of [
      480,
      650,
      930
    ]) {
      for (let phase = 0; phase < 36; phase += 3) {
        const actor = animator();

        const input = {
          ...pet,
          stage,
          facing: "right",
          gait: {
            period,
            phase: () => {
              return phase * Math.PI / 18;
            }
          }
        };

        actor.advance(input, 0);
        const next = {
          ...input,
          facing: "left"
        };

        for (let i = 0; i <= 20; i++) {
          const frame = actor.advance(next, i === 0 ? 0 : .165 / 20);

          assert.ok(i !== 10 || Math.abs(frame.turn - .5) < 1e-8);
          checkClearance(frame, stage, `${stage} ${period} 毫秒 ${phase} 起步掉头第 ${i} 帧`);
        }
      }
    }
  }
});
