import assert from "node:assert/strict";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";

import inspect from "./helpers/inspectPet.mjs";

for (const kind of [
  "cat",
  "dog"
]) {
  test(`${kind} 三个成长阶段迈步、伸爪、转身时肩髋与腕踝连续，远侧前掌和前腿一起切换遮挡`, async () => {
    const {
      sample, transition, mask, layers
    } = await inspect(kind);

    assert.ok(layers.get("Paws_FootFR").offset < layers.get("Base_Body").offset);
    assert.ok(layers.get("Paws_FootFrontFR").offset > layers.get("Base_Body").offset);

    function connected(label) {
      const torso = mask("Base_Body");

      for (const id of [
        "FL",
        "FR",
        "HL",
        "HR"
      ]) {
        const leg = id === "FR" ? mask("Base_LegFR", "Base_LegFarFR") : mask(`Base_Leg${id}`);

        const paw = id === "FR" ? mask("Paws_FootFR", "Paws_FootFrontFR") : mask(`Paws_Foot${id}`);

        assert.ok(leg.intersection(torso).size > 350, `${label} ${id} 肩髋脱节`);
        assert.ok(leg.intersection(paw).size > 45, `${label} ${id} 末端脱节`);
      }
    }

    for (const stage of [
      0,
      1,
      2
    ]) {
      for (let i = 0; i < 20; i++) {
        sample(stage, "run", i / 24);
        connected(`${stage} 迈步 ${i}`);
        assert.equal(mask("Paws_FootFrontFR").size, 0);
      }

      for (const pose of [
        "idle",
        "play",
        "feed",
        "rest",
        "stretch",
        "pet"
      ]) {
        sample(stage, pose, .42);
        connected(`${stage} ${pose}`);

        for (const dt of [
          .06,
          .11,
          .15
        ]) {
          transition(stage, pose, "run", .42, dt);
          connected(`${stage} ${pose} 起身 ${dt}`);
          transition(stage, "run", pose, .21, dt);
          connected(`${stage} ${pose} 收脚 ${dt}`);
        }
      }
    }
  });

  test(`${kind} 在不同步相停下时至少保留一只支撑脚`, () => {
    for (let i = 0; i < 32; i++) {
      const input = {
        kind,
        scene: "desktop",
        pose: "run",
        stage: 0,
        gait: {
          period: 900,
          phase: () => {
            return i * Math.PI / 16;
          }
        }
      };

      const {
        advance
      } = actor();

      advance(input, 0);

      for (let j = 0; j < 14; j++) {
        const p = advance({
          ...input,
          pose: "idle"
        }, 1 / 60);

        assert.ok(Math.min(p.ParamLiftHL, p.ParamLiftHR, p.ParamLiftFL, p.ParamLiftFR) < 1e-6);
      }
    }
  });
}
