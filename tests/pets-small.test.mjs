import assert from "node:assert/strict";
import test from "node:test";

import inspectControl from "./helpers/inspectControl.mjs";

const stages = [
  0,
  1,
  2
];

for (const kind of [
  "rabbit",
  "hamster",
  "guinea-pig",
  "chinchilla"
]) {
  test(`${kind} 咀嚼时两爪捧稳食物，食物碰到嘴且不挡鼻头`, async () => {
    const {
      sample, mask
    } = await inspectControl(kind);

    for (const stage of stages) {
      for (const time of [
        0,
        .13,
        .37,
        .86,
        1.3,
        1.71,
        2.45
      ]) {
        sample(stage, "feed", time);
        const food = mask("Treat");

        assert.ok(!food.isDisjointFrom(mask("Paws_FootFL")));
        assert.ok(!food.isDisjointFrom(mask("Paws_FootFrontFR")));
        assert.equal(food.isDisjointFrom(mask("Smile", "Mouth", "Teeth")), time > 2);
        assert.ok(food.isDisjointFrom(mask("Nose_Button", "Eyes_IrisL", "Eyes_IrisR")));
      }
    }
  });
}

test("兔子叼住柳草圈，抛出再接回时不遮眼", async () => {
  const {
    sample, mask
  } = await inspectControl("rabbit");

  for (const stage of stages) {
    for (let i = 0; i < 32; i++) {
      sample(stage, "play", i / 20);
      const ring = mask("WillowRing");

      assert.ok(ring.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));

      if (i <= 8 || i >= 26 || i === 17) {
        assert.equal(ring.isDisjointFrom(mask("Mouth", "Teeth")), i === 17);
      }
    }
  }
});

test("仓鼠快跑时至少有一只脚掌踏在轮内侧，跑轮旋转且支架静止", async () => {
  const {
    sample, mask
  } = await inspectControl("hamster");

  for (const stage of stages) {
    sample(stage, "play", 0);
    const wheel = mask("Wheel");

    const stand = mask("Stand");

    for (let i = 0; i < 20; i++) {
      sample(stage, "play", i / 40);
      const paws = mask("Paws_FootFL", "Paws_FootFR", "Paws_FootHL", "Paws_FootHR");

      let radius = 0;

      for (const pixel of paws) {
        radius = Math.max(radius, Math.hypot(pixel % 256 - 128, Math.floor(pixel / 256) - 120));
      }

      assert.ok(radius >= 92 && radius < 100, String(radius));
    }

    assert.deepEqual(stand, mask("Stand"));
    assert.notDeepEqual(wheel, mask("Wheel"));
  }
});

test("豚鼠往返跳过雏菊，每次腾空时四足从花朵上方通过", async () => {
  const {
    sample, mask
  } = await inspectControl("guinea-pig");

  for (const stage of stages) {
    for (const time of [
      0,
      .27,
      .34,
      .44,
      .54,
      .6,
      1,
      1.32,
      1.44,
      1.55
    ]) {
      sample(stage, "play", time);
      const flower = mask("Daisy");

      const paws = mask("Paws_FootFL", "Paws_FootFrontFR", "Paws_FootHL", "Paws_FootFrontHR");

      assert.ok(flower.isDisjointFrom(paws));

      if (time === .44 || time === 1.44) {
        assert.ok(Math.max(...paws) < Math.min(...flower));
      }
    }
  }
});

test("龙猫侧身蹭沙会闭眼扬沙，脚掌在盆边以内", async () => {
  const {
    sample, mask, layers
  } = await inspectControl("chinchilla");

  assert.ok(layers.get("SandBath").offset > layers.get("Paws_FootFL").offset);

  for (const stage of stages) {
    sample(stage, "play", 0);
    const dust = mask("Dust0");

    for (const time of [
      .25,
      .75
    ]) {
      sample(stage, "play", time);
      assert.equal(mask("Eyes_IrisL", "Eyes_IrisR").size, 0);
      assert.notDeepEqual(mask("Dust0"), dust);
      assert.ok(Math.max(...mask("Paws_FootHL", "Paws_FootFrontHR")) < Math.max(...mask("SandBath")));
    }
  }
});
