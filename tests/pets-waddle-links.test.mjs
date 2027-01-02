import assert from "node:assert/strict";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";

import inspectControl from "./helpers/inspectControl.mjs";

const periods = {
  duck: .62,
  chick: .42,
  penguin: .71,
  parrot: .56,
  turtle: 1.23
};

for (const [
  kind,
  period
] of Object.entries(periods)) {
  const turtle = kind === "turtle";

  const flying = kind === "parrot";

  const feet = turtle ? [
    "HL",
    "HR",
    "FL",
    "FR"
  ] : [
    "L",
    "R"
  ];

  const wings = flying ? [
    "Base_WingL",
    "Base_WingR",
    "Base_WingFar"
  ] : [
    "Tip_WingL",
    "Tip_WingR"
  ];

  test(`${kind} 行进、收脚和姿态切换时可见的足根与翼根始终连接躯干，支撑脚保持高度`, async () => {
    const {
      mask, sample, transition
    } = await inspectControl(kind);

    for (const stage of [
      0,
      1,
      2
    ]) {
      const floor = {};

      function check(label, running) {
        const body = turtle ? mask("Belly_Plastron", "Belly_Rim", "Tip_Dome") : mask("Base_Body");

        const frame = `${stage} ${label}`;

        const paws = {};

        for (const id of feet) {
          const foot = mask(flying ? `Paws_Toes${id}` : `Paws_Foot${id}`);

          paws[id] = foot;

          if (flying && running) {
            assert.equal(foot.size, 0, frame);

            continue;
          }

          // 缩进龟壳和收爪起飞的过渡帧允许整只脚隐去。
          if (foot.size === 0 && (turtle || flying) && !running && label !== "idle") {
            continue;
          }

          assert.ok(foot.intersection(body).size > 64, `${frame} ${id} 足根`);

          if (running && running[`ParamLift${id}`] === 0 && !running.ParamJump) {
            const bottom = Math.floor(Math.max(...foot) / 256);

            floor[id] ??= bottom;
            assert.ok(Math.abs(bottom - floor[id]) <= 1, `${frame} ${id} 落地高度`);
            assert.ok(foot.difference(body).size > 40, `${frame} ${id} 落地脚掌`);
          }
        }

        if (turtle) {
          assert.ok(paws.FL.isDisjointFrom(paws.HL), `${frame} 近侧前后脚碰撞`);
          assert.ok(paws.FR.isDisjointFrom(paws.HR), `${frame} 远侧前后脚碰撞`);

          return;
        }

        if (running?.ParamSlide > .95) {
          const near = paws.L.difference(body);

          const far = paws.R.difference(body);

          assert.ok(near.difference(far).size > 60, `${frame} 腹滑时近侧脚蹼`);
          assert.ok(far.difference(near).size > 60, `${frame} 腹滑时远侧脚蹼`);
        }

        let visible = 0;

        for (const id of wings) {
          const wing = mask(id);

          if (!flying || wing.size > 0) {
            assert.ok(wing.intersection(body).size > 64, `${frame} ${id} 翼根`);
            visible++;
          }
        }

        assert.ok(visible >= 2, frame);
      }

      const times = Array.from({
        length: 16
      }, (_value, index) => {
        return period * index / 16;
      });

      if (kind === "penguin") {
        times.push(1.67, 1.94, 2.1, 2.42, 2.7, 3.15);
      }

      for (const time of times) {
        const input = {
          stage,
          kind,
          pose: "run",
          scene: "garden"
        };

        const driver = actor();

        driver.advance(input, 0);
        sample(stage, "run", time);
        check(`run ${time}`, driver.advance(input, time));
      }

      if (!flying) {
        assert.equal(Object.keys(floor).length, feet.length);
      }

      for (const pose of [
        "idle",
        "stretch",
        "feed",
        "play",
        "pet",
        "rest"
      ]) {
        sample(stage, pose, .45);
        check(pose);
        transition(stage, "run", pose, 2.1, .11);
        check(`run → ${pose}`);
        transition(stage, pose, "run", .5, .08);
        check(`${pose} → run`);
      }
    }
  });
}
