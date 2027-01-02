import assert from "node:assert/strict";
import test from "node:test";

import inspectControl from "./helpers/inspectControl.mjs";

const legs = [
  "FL",
  "FR",
  "HL",
  "HR"
];

function verify({
  layers, mask
}, label) {
  const torso = mask("Base_Body");

  const feet = {};

  const visible = (...ids) => {
    return mask(...ids.filter(id => {
      return layers.has(id);
    }));
  };

  for (const id of legs) {
    const limb = visible(`Base_Leg${id}`, `Base_LegFar${id}`, `Base_LegFront${id}`);

    const sole = visible(`Paws_Foot${id}`, `Paws_FootFront${id}`);

    assert.ok(limb.intersection(torso).size > 60, `${label} ${id} 肩髋脱离身体`);
    assert.ok(sole.intersection(limb).size > 35, `${label} ${id} 足腕脱离小腿`);
    feet[id] = sole;
  }

  // 近侧足不穿插。远侧后足收回时忽略藏在腹部后面的纹理。
  assert.ok(feet.FL.isDisjointFrom(feet.HL), `${label} 近侧前后足重叠`);
  const rear = layers.has("Paws_FootFrontHR") && mask("Paws_FootFrontHR").size > 0 ? feet.HR : feet.HR.difference(torso);

  assert.ok(feet.FR.intersection(rear).size < Math.min(feet.FR.size, feet.HR.size) * .1, `${label} 远侧后足穿过前掌`);
}

for (const kind of [
  "hedgehog",
  "capybara",
  "ferret",
  "fox",
  "red-panda"
]) {
  test(`${kind} 侧身迈步、收脚及转向时肩髋与身体相连，脚掌包住腕踝`, async () => {
    const pet = await inspectControl(kind);

    for (const stage of [
      0,
      1,
      2
    ]) {
      for (let step = 0; step < 14; step++) {
        pet.sample(stage, "run", step / 17);
        verify(pet, `${kind} ${stage} 走跑 ${step}`);
      }

      pet.sample(stage, "stretch", 1.5);
      verify(pet, `${kind} ${stage} 伸展`);

      // 侧卧切换曾把短足压缩到与髋关节同高，单独检查跨过身体中线的那几帧。
      pet.transition(stage, "run", "rest", .21, kind === "hedgehog" ? .088 : .108);
      verify(pet, `${kind} ${stage} 趴下`);
      pet.transition(stage, "rest", "run", 0, .104);
      verify(pet, `${kind} ${stage} 起身`);

      for (const delta of [
        .04,
        .07,
        .1,
        .13,
        .16
      ]) {
        pet.transition(stage, "idle", "run", .2, delta);
        verify(pet, `${kind} ${stage} 出发 ${delta}`);
        pet.transition(stage, "run", "idle", .21, delta);
        verify(pet, `${kind} ${stage} 停下 ${delta}`);
      }
    }
  });
}
