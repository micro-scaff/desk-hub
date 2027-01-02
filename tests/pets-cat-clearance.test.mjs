/** 用真实动作时钟和每条腿的最终掌心坐标，覆盖快速切换、翻身与步态交接。 */
import assert from "node:assert/strict";
import test from "node:test";

import actions from "@/modules/pets/model/cat/actions";
import animator from "@/modules/pets/model/cat/animator";
import skeleton from "@/modules/pets/model/cat/rig/skeleton";
import target from "@/modules/pets/model/cat/rig/target";
import profiles from "@/modules/pets/model/cat/stages/profiles";

const legs = [
  "HR",
  "HL",
  "FR",
  "FL"
];

/**
 * 按模型掌垫的纵横比检测脚掌中心有没有挤在一起，允许毛边和远侧轮廓被正常遮挡。
 * @param frame 当前骨架帧。
 * @param stage 体型阶段。
 * @param label 当前动作与中断位置。
 * @param step 采样帧号。
 * @returns {void} 无返回值。
 */
function check(frame, stage, label, step) {
  const rig = skeleton(frame, stage);

  const centers = legs.map(id => {
    return target(rig, id).end;
  });

  for (const [
    i,
    a
  ] of centers.entries()) {
    for (let j = i + 1; j < centers.length; j++) {
      const b = centers[j];

      const d = Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.4);

      if (d < 15 || !Number.isFinite(d)) {
        assert.fail(`${label} 第 ${step} 帧 ${legs[i]} 和 ${legs[j]} 掌心间距 ${d}`);
      }
    }
  }
}

for (const stage of [
  0,
  1,
  2
]) {
  const input = {
    kind: "cat",
    scene: "garden",
    pose: "idle",
    stage
  };

  test(`${stage} 每种动作分别在准备、发力、保持、回收时切走，四掌独立接到新动作`, () => {
    for (const old of actions) {
      const from = {
        ...input,
        catAction: old
      };

      const choices = actions.filter(action => {
        return action !== old;
      });

      for (const catAction of choices) {
        const next = {
          ...input,
          catAction
        };

        for (const t of [
          .18,
          .85,
          1.59,
          2.28
        ]) {
          const actor = animator();

          const label = `${stage} ${old} ${t} 秒 → ${catAction}`;

          actor.advance(from, 0);
          actor.advance(from, t / profiles[stage].tempo);
          actor.advance(next, 0);

          for (let i = 1; i <= 24; i++) {
            check(actor.advance(next, 1 / 60), stage, label, i);
          }
        }
      }
    }
  });

  test(`${stage} 翻滚时前后掌沿不同弧线收放，仰躺和回正均不重叠`, () => {
    const actor = animator();

    for (let i = 0; i <= 560; i++) {
      check(actor.advance({
        ...input,
        catAction: "roll"
      }, 1 / (120 * profiles[stage].tempo)), stage, "翻滚", i);
    }
  });

  test(`${stage} 跨步和收爪时不在等高处突然改换领先脚`, () => {
    for (const [
      old,
      catAction,
      time
    ] of [
        [
          "walk",
          "cuddle",
          1.59
        ],
        [
          "stalk",
          "trot",
          2.28
        ],
        [
          "wash",
          "start",
          2.28
        ],
        [
          "trot",
          "idle",
          .85
        ],
        [
          "pounce",
          "sit",
          .85
        ]
      ]) {
      const actor = animator();

      const from = {
        ...input,
        catAction: old
      };

      const next = {
        ...input,
        catAction
      };

      actor.advance(from, 0);
      actor.advance(from, time / profiles[stage].tempo);
      let prior = actor.advance(next, 0);

      let last = prior;

      for (let i = 0; i < 100; i++) {
        const frame = actor.advance(next, 1 / 240);

        for (const leg of legs) {
          for (const key of [
            `ParamLift${leg}`,
            `ParamStep${leg}`
          ]) {
            const difference = frame[key] - 2 * last[key] + prior[key];

            assert.ok(Math.abs(difference) < 7, `${old} → ${catAction} ${key} 第 ${i} 帧`);
          }
        }

        prior = last;
        last = frame;
      }
    }
  });
}
