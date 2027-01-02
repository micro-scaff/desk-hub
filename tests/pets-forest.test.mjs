import assert from "node:assert/strict";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";

import inspectControl from "./helpers/inspectControl.mjs";

const stages = [
  0,
  1,
  2
];

function centerY(pixels) {
  assert.ok(pixels.size);
  let total = 0;

  for (const i of pixels) {
    total += Math.floor(i / 256);
  }

  return total / pixels.size;
}

for (const kind of [
  "ferret",
  "fox",
  "red-panda"
]) {
  test(`${kind} 进食时口鼻与食物位置正确，吞咽时分离`, async () => {
    const {
      sample, mask
    } = await inspectControl(kind);

    for (const stage of stages) {
      for (const time of [
        .15,
        .7,
        1.4,
        2.45
      ]) {
        sample(stage, "feed", time);
        const snack = mask("Treat");

        const label = `${kind} ${stage} ${time}`;

        assert.ok(snack.isDisjointFrom(mask("Nose_Button")), label);

        if (kind === "fox") {
          if (time === 2.45) {
            assert.equal(mask("Tongue").size, 0);
          }

        } else {
          for (const paw of [
            "Paws_FootFL",
            "Paws_FootFrontFR"
          ]) {
            assert.ok(!snack.isDisjointFrom(mask(paw)), `${label} ${paw}`);
          }

          if (time === .15) {
            assert.ok(!snack.isDisjointFrom(mask("Mouth")), label);
          } else if (time === 2.45) {
            assert.ok(snack.isDisjointFrom(mask("Smile", "Mouth")), label);
          }
        }
      }
    }
  });

  test(`${kind} 玩具接触前掌，玩耍和侧睡时不遮眼`, async () => {
    const {
      sample, mask
    } = await inspectControl(kind);

    for (const stage of stages) {
      for (const time of [
        .1,
        .36,
        .42,
        .48,
        .82
      ]) {
        sample(stage, "play", time);
        const target = {
          ferret: "Bag",
          fox: "Leaf",
          "red-panda": "Plush"
        }[kind];

        const toy = mask(target);

        assert.ok(toy.isDisjointFrom(mask("Eyes_IrisR", "Eyes_IrisL")));

        if (kind === "fox") {
          assert.equal(!toy.isDisjointFrom(mask("Paws_FootFrontFR")), time >= .36 && time <= .48, `${kind} ${stage} ${time}`);
        }else{
          assert.ok(!toy.isDisjointFrom(mask("Paws_FootFrontFR")));
          assert.ok(!toy.isDisjointFrom(mask("Paws_FootFL")));
        }
      }

      for (const time of [
        0,
        4,
        16
      ]) {
        sample(stage, "rest", time);
        const tail = mask("Base_Wrap");

        assert.ok(tail.size > 0);
        assert.ok(tail.isDisjointFrom(mask("ClosedL", "ClosedR")));
      }
    }
  });
}

test("雪貂钻行时背部拱起，头部下探，舒展时还原", async () => {
  const {
    sample, mask
  } = await inspectControl("ferret");

  for (const stage of stages) {
    sample(stage, "run", 0);
    const back = centerY(mask("Base_Body"));

    const nose = centerY(mask("Nose_Button"));

    sample(stage, "run", .19);
    assert.ok(centerY(mask("Base_Body")) > back + 8);
    assert.ok(centerY(mask("Nose_Button")) < nose - 4);
  }
});

test("狐狸扑叶时后掌离地，睡觉时用尾尖盖住吻部", async () => {
  const {
    sample, mask, layers
  } = await inspectControl("fox");

  for (const stage of stages) {
    sample(stage, "play", 0);
    const heel = centerY(mask("Paws_FootHL"));

    sample(stage, "play", .42);
    assert.ok(centerY(mask("Paws_FootHL")) < heel - 20);
    sample(stage, "rest", 0);
    assert.ok(layers.get("Tip_Wrap").offset > layers.get("Muzzle").offset);
    assert.ok(!mask("Tip_Wrap").isDisjointFrom(mask("Muzzle")));
  }
});

test("小熊猫待机举爪露出肉垫，睡觉时两爪搭在环尾上方", async () => {
  const {
    sample, mask, layers
  } = await inspectControl("red-panda");

  for (const stage of stages) {
    sample(stage, "idle", 0);
    assert.equal(mask("PadsFL", "PadsFR").size, 0);
    sample(stage, "idle", 5.23);
    assert.ok(mask("PadsFL").size > 0 && mask("PadsFR").size > 0);
    sample(stage, "rest", 4);
    const tail = mask("Base_Wrap");

    for (const paw of [
      "Paws_FootFL",
      "Paws_FootFrontFR"
    ]) {
      assert.ok(layers.get(paw).offset > layers.get("Tip_Wrap").offset);
      assert.ok(!tail.isDisjointFrom(mask(paw)));
    }
  }
});

test("雪貂双掌抓住袋沿，探出头后再藏回纸袋", async () => {
  const {
    sample, mask, layers
  } = await inspectControl("ferret");

  assert.ok(layers.get("Bag").offset > layers.get("Nose_Button").offset);

  for (const stage of stages) {
    sample(stage, "play", 0);
    assert.ok(mask("Bag").isDisjointFrom(mask("Nose_Button")));
    sample(stage, "play", .5);
    assert.ok(!mask("Bag").isDisjointFrom(mask("Nose_Button")));
  }
});

test("狐狸连舔三次红果，果子始终放在前掌之间", async () => {
  const {
    sample, mask
  } = await inspectControl("fox");

  for (const stage of stages) {
    for (const time of [
      0,
      .8,
      1.6
    ]) {
      sample(stage, "feed", time);
      const fruit = mask("Treat");

      assert.ok(!fruit.isDisjointFrom(mask("Tongue")));
      assert.ok(fruit.isDisjointFrom(mask("Paws_FootFL", "Paws_FootFrontFR")));
    }
  }
});

test("小熊猫举高布偶时抱紧双爪，随后再放回腿上", async () => {
  const {
    sample, mask
  } = await inspectControl("red-panda");

  for (const stage of stages) {
    sample(stage, "play", 0);
    const toy = centerY(mask("Plush"));

    sample(stage, "play", 1);
    assert.ok(centerY(mask("Plush")) < toy - 25);
    sample(stage, "play", 2);
    assert.equal(centerY(mask("Plush")), toy);
  }
});

function gait(kind, seconds) {
  const driver = actor();

  const input = {
    kind,
    stage: 0,
    pose: "run",
    scene: "garden"
  };

  driver.advance(input, 0);

  return driver.advance(input, seconds);
}

test("雪貂前足成对支撑后蹬后腿，狐狸对角换脚，小熊猫四拍踏实轮换", () => {
  const front = gait("ferret", .08);

  const back = gait("ferret", .21);

  assert.ok(front.ParamLiftFL === 0 && front.ParamLiftFR === 0 && front.ParamLiftHR > 0 && front.ParamLiftHL > 0);
  assert.ok(back.ParamLiftFL > 0 && back.ParamLiftFR > 0 && back.ParamLiftHR === 0 && back.ParamLiftHL === 0);
  const diagonal = gait("fox", .08);

  assert.ok(diagonal.ParamLiftFR === 0 && diagonal.ParamLiftHL === 0 && diagonal.ParamLiftFL > 0 && diagonal.ParamLiftHR > 0);
  const air = gait("fox", .232);

  assert.ok(air.ParamJump < -3);
  const feet = new Set();

  for(let j = 0;j < 64;j++) {
    const frame = gait("red-panda", j * .67 / 64);

    const planted = [
      "FL",
      "FR",
      "HL",
      "HR"
    ].filter(id => {
      return frame[`ParamLift${id}`] === 0;
    });

    assert.ok(planted.length >= 2);
    feet.add(planted.join(","));
  }

  assert.ok(feet.size >= 4);
});
