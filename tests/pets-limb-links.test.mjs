import assert from "node:assert/strict";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";
import parts from "@/modules/pets/model/rig/parts";

import inspectControl from "./helpers/inspectControl.mjs";

const periods = {
  rabbit: .66,
  hamster: .31,
  "guinea-pig": .46,
  chinchilla: .51,
  squirrel: .57,
  "sugar-glider": 1.16
};

const feet = [
  "FL",
  "FR",
  "HL",
  "HR"
];

for (const [
  kind,
  period
] of Object.entries(periods)) {
  test(`${kind} 迈步、洗脸和转身时肩髋与手脚始终有实色连接`, async () => {
    const {
      sample, transition, mask
    } = await inspectControl(kind);

    function connected(label) {
      const body = mask("Base_Body");

      for (const id of feet) {
        const far = id.endsWith("R");

        const limb = far ? mask(`Base_Leg${id}`, `Base_LegFar${id}`) : mask(`Base_Leg${id}`);

        const paw = far ? mask(`Paws_Foot${id}`, `Paws_FootFront${id}`) : mask(`Paws_Foot${id}`);

        assert.ok(body.intersection(limb).size > 90, `${label} ${id} 肩髋`);
        assert.ok(paw.intersection(limb).size > 20, `${label} ${id} 腕踝`);

        if (kind === "sugar-glider") {
          const web = mask(`Belly_Web${id[1]}`);

          if (web.size > 0) {
            assert.ok(!web.isDisjointFrom(body), `${label} ${id} 飞膜根部`);
            assert.ok(!web.isDisjointFrom(paw), `${label} ${id} 飞膜末端`);
          }
        }
      }
    }

    for (const stage of [
      0,
      1,
      2
    ]) {
      for (let i = 0; i < 24; i++) {
        sample(stage, "run", period * i / 24);
        connected(`阶段 ${stage} 步相 ${i}`);
      }

      for (const time of [
        4,
        4.54,
        4.64,
        4.88,
        4.93,
        5.12
      ]) {
        sample(stage, "idle", time);
        connected(`阶段 ${stage} 洗脸 ${time}`);
      }

      for (const [
        from,
        to,
        start
      ] of [
          [
            "idle",
            "stretch",
            4.54
          ],
          [
            "run",
            "stretch",
            period * .57
          ],
          [
            "run",
            "play",
            period * .65
          ],
          [
            "feed",
            "run",
            .42
          ],
          [
            "play",
            "rest",
            .55
          ]
        ]) {
        for (let i = 1; i <= 6; i++) {
          transition(stage, from, to, start, i / 36);
          connected(`阶段 ${stage} ${from}→${to} 帧 ${i}`);
        }
      }
    }
  });
}

test("洗脸时前掌经过肩线，肩帽在相邻帧内不绕腕翻转", () => {
  for (const kind of Object.keys(periods)) {
    for (const stage of [
      0,
      1,
      2
    ]) {
      const input = {
        stage,
        kind,
        pose: "idle",
        scene: "garden"
      };

      const driver = actor();

      const previous = {};

      driver.advance(input, 0);
      driver.advance(input, 3);

      for (let frame = 0; frame < 240; frame++) {
        const model = parts(kind, driver.advance(input, 1 / 60), {});

        for (const arm of [
          "Base_LegFL",
          "Base_LegFR"
        ]) {
          const [
            x,
            y
          ] = model[arm].point(0, -12);

          const [
            u,
            v
          ] = previous[arm] ?? [
            x,
            y
          ];

          // 一帧最多移动约半个肩宽，允许掌心盖住收折的前臂。
          assert.ok(Math.hypot(x - u, y - v) < 16, `${kind} ${stage} ${arm} ${frame}`);

          previous[arm] = [
            x,
            y
          ];
        }
      }
    }
  }
});
