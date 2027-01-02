/** 用真实的奶糖动作时钟复现快速改选、巡演切场和被打断的肢体接触。 */
import assert from "node:assert/strict";
import test from "node:test";

import actions from "@/modules/pets/model/cat/actions";
import animator from "@/modules/pets/model/cat/animator";
import parts from "@/modules/pets/model/cat/parts";
import tourStep from "@/modules/pets/model/cat/preview/tourStep";
import profiles from "@/modules/pets/model/cat/stages/profiles";

/**
 * 生成不受桌面路线干扰的庭院试播指令。
 * @param catAction 本次试播动作。
 * @param stage 成长阶段。
 * @returns 奶糖模型的庭院输入。
 */
function preview(catAction, stage = 1) {
  return {
    kind: "cat",
    scene: "garden",
    pose: "idle",
    stage,
    catAction
  };
}

/**
 * 进食、扑球、抓握、梳洗各自需要独占足端或口鼻，移动时不保留这些约束。
 * @param frame 动画时钟给出的当前骨架。
 * @param label 失败时显示的动作和阶段。
 * @returns {void} 无返回值。
 */
function exclusive(frame, label) {
  const active = [
    "food",
    "ball",
    "drag",
    "paw",
    "scratch",
    "walk"
  ].filter(key => {
    return frame[key] > 0;
  });

  assert.ok(active.length <= 1, `${label} 同时启用 ${active.join(",")}`);
  assert.ok(!frame.feed || frame.food > 0, label);
  assert.ok(Object.values(frame).every(value => {
    return Number.isFinite(value);
  }), label);
}

test("进食和扑球双向切换，原道具先在原处消失，新道具再淡入", () => {
  for (const first of [
    "feed",
    "pounce"
  ]) {
    const actor = animator();

    const eating = first === "feed";

    const old = eating ? "food" : "ball";

    const next = eating ? "ball" : "food";

    const input = preview(eating ? "pounce" : "feed");

    actor.advance(preview(first), 0);
    const last = actor.advance(preview(first), eating ? 4.48 : .96);

    assert.deepEqual(actor.advance(input, 0), last);

    for (let step = 1; step <= 10; step++) {
      const frame = actor.advance(input, .04);

      const model = parts(frame, 1);

      exclusive(frame, first);

      if (step < 5) {
        assert.ok(model[old].alpha > 0 && model[old].alpha < 1);
        assert.equal(model[next].alpha, 0);

        if (!eating) {
          assert.equal(frame.ballX, last.ballX);
          assert.equal(frame.ballY, last.ballY);
        }
      } else if (step < 10 && step > 5) {
        assert.ok(model[next].alpha > 0 && model[next].alpha < 1);
        assert.equal(model[old].alpha, 0);
      }
    }

    assert.equal(actor.advance(input, .02)[next], 1);
  }
});

test("梳洗、翻身、抱起被打断，先撤去旧接触，连点时只保留最后的动作", () => {
  for (const [
    name,
    time,
    next
  ] of [
      [
        "wash",
        2.05,
        "run"
      ],
      [
        "scratch",
        1.57,
        "carry"
      ],
      [
        "roll",
        1.55,
        "feed"
      ],
      [
        "struggle",
        .96,
        "walk"
      ]
    ]) {
    const actor = animator();

    actor.advance(preview(name), 0);
    let frame = actor.advance(preview(name), time);

    for (const choice of [
      next,
      "feed",
      "pounce",
      "struggle",
      "turn",
      "wash",
      "feed",
      "pounce"
    ]) {
      const input = preview(choice);

      assert.deepEqual(actor.advance(input, 0), frame);

      for (let i = 0; i < 8; i++) {
        frame = actor.advance(input, .018);
        exclusive(frame, `${name} → ${choice}`);
        assert.ok(!frame.food || frame.roll === 0 || frame.roll === 1);
      }
    }

    assert.equal(actor.advance(preview("pounce"), .3).ball, 1);
  }
});

test("同一悬挂姿势从抱起进入挣扎时不落地，普通走跑切换保持连续承重", () => {
  const lifted = animator();

  lifted.advance(preview("carry"), 0);
  const walking = animator();

  walking.advance(preview("walk"), 0);

  for (let i = 0; i < 24; i++) {
    assert.equal(lifted.advance(preview("struggle"), .02).drag, 1);
    assert.equal(walking.advance(preview("run"), .02).walk, 1);
  }
});

test("各阶段所有不同动作均可从中途互相切换，腾空后完成落地再抬爪梳洗", () => {
  for (const stage of [
    0,
    1,
    2
  ]) {
    for (const old of actions) {
      const from = preview(old, stage);

      const choices = actions.filter(next => {
        return next !== old;
      });

      for (const next of choices) {
        const actor = animator();

        const target = preview(next, stage);

        const label = `${stage} ${old} → ${next}`;

        const moment = old === "run" ? .47 * .4215 : 1.56;

        actor.advance(from, 0);
        actor.advance(from, moment / profiles[stage].tempo);
        actor.advance(target, 0);

        for (let i = 0; i < 21; i++) {
          const frame = actor.advance(target, .02);

          exclusive(frame, label);
          assert.ok(!frame.jump || (!frame.scratch && !frame.paw), label);
          assert.ok(!frame.drag || (!frame.turn && !frame.stretch), label);
        }
      }
    }
  }
});

test("自动巡演逐龄播放完整动作，梳洗收爪、吞咽、落地后再切场", () => {
  for (const stage of [
    0,
    1,
    2
  ]) {
    const actor = animator();

    let state = {
      actual: false,
      action: actions[0],
      stage,
      tour: true
    };

    for (const action of actions) {
      assert.equal(state.action, action);
      const step = tourStep(state);

      const input = preview(action, stage);

      const frames = Math.round(step.delay * .03);

      let frame = actor.advance(input, 0);

      for (let i = 0; i < frames; i++) {
        frame = actor.advance(input, 1 / 30);
        exclusive(frame, `${stage} ${action} 第 ${i} 帧`);
      }

      if ([
        "lick",
        "wash",
        "scratch",
        "roll",
        "feed",
        "pounce",
        "turn"
      ].includes(action)) {
        assert.equal(frame.paw + frame.scratch + frame.lie + frame.jump + frame.turn + frame.tongue + frame.swallow, 0, action);
      }

      if (action === "feed") {
        const t = step.delay * profiles[stage].tempo / 1000;

        assert.ok(t > 3.26 && t < 3.63);
      }

      state = step.advance(state);
    }

    assert.equal(state.action, actions[0]);
  }
});

test("换场计时到达时若已手选、暂停、重开或关闭，旧回调不改写新选择", () => {
  const state = {
    stage: 1,
    action: "feed",
    actual: false,
    tour: true
  };

  const step = tourStep(state);

  assert.equal(step.advance(state).action, "pounce");

  for (const current of [
    undefined,
    {
      ...state,
      tour: false,
      action: "roll"
    },
    {
      ...state,
      tour: false
    },
    {
      ...state
    }
  ]) {
    assert.equal(step.advance(current), current);
  }
});
