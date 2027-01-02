import assert from "node:assert/strict";
import test from "node:test";

import inspectControl from "./helpers/inspectControl.mjs";

const stages = [
  0,
  1,
  2
];

for (const kind of [
  "squirrel",
  "sugar-glider"
]) {
  const glider = kind === "sugar-glider";

  test(glider ? "蜜袋鼯捧蜜杯，舔到花蜜后收舌吞咽" : "松鼠双掌转动橡果，吞咽时放下", async () => {
    const {
      sample, mask
    } = await inspectControl(kind);

    for (const stage of stages) {
      for (const time of [
        0,
        .78,
        1.58,
        2.45
      ]) {
        sample(stage, "feed", time);
        const food = mask("Treat");

        assert.ok(!food.isDisjointFrom(mask("Paws_FootFL")));
        assert.ok(!food.isDisjointFrom(mask("Paws_FootFrontFR")));
        const mouth = glider ? mask("Tongue") : mask("Smile", "Mouth", "Teeth");

        assert.equal(food.isDisjointFrom(mouth), time > 2);
        assert.ok(food.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));
      }
    }
  });

  test(glider ? "蜜袋鼯攀援摘星时一爪始终握住树枝" : "松鼠跳起抛出松果再双掌接回", async () => {
    const {
      sample, mask
    } = await inspectControl(kind);

    for (const stage of stages) {
      let contact = 0;

      for (let i = 0; i < 36; i++) {
        sample(stage, "play", i / 24);
        const toy = mask(glider ? "Star" : "PineCone");

        const paw = mask("Paws_FootFrontFR");

        const eyes = mask("Eyes_IrisL", "Eyes_IrisR");

        if (!toy.isDisjointFrom(paw)) {
          contact++;
        }

        assert.ok(eyes.isDisjointFrom(toy));
        assert.ok(eyes.isDisjointFrom(paw));

        if (glider) {
          assert.ok(!mask("Paws_FootFL").isDisjointFrom(mask("Branch")));
        }
      }

      assert.ok(contact >= 3 && contact < 25, `${kind} ${stage} 接触玩具 ${contact} 帧`);

      if (!glider) {
        for (const t of [
          0,
          .7,
          1.28
        ]) {
          sample(stage, "play", t);
          const cone = mask("PineCone");

          for (const hand of [
            "Paws_FootFL",
            "Paws_FootFrontFR"
          ]) {
            assert.equal(cone.isDisjointFrom(mask(hand)), t === .7);
          }
        }
      }
    }
  });
}

test("蜜袋鼯起跳后两侧飞膜连到手脚，落地时完全折起", async () => {
  const {
    sample, mask
  } = await inspectControl("sugar-glider");

  for (const stage of stages) {
    for (const side of [
      "L",
      "R"
    ]) {
      const id = `Belly_Web${side}`;

      sample(stage, "run", .21);
      assert.equal(mask(id).size, 0);
      sample(stage, "run", .73);
      const membrane = mask(id);

      assert.ok(membrane.size > 1500);
      assert.ok(!membrane.isDisjointFrom(mask(`Paws_FootF${side}`)));
      assert.ok(!membrane.isDisjointFrom(mask(`Paws_FootH${side}`)));
      sample(stage, "run", 1.16);
      assert.equal(mask(id).size, 0);
    }
  }
});

test("松鼠后足蹬离地面进入腾空，落地时前掌先承重", async () => {
  const {
    sample, mask
  } = await inspectControl("squirrel");

  function lowest(id) {
    const pixels = mask(`Paws_Foot${id}`);

    return Math.floor(Math.max(...pixels) / 256);
  }

  for (const stage of stages) {
    sample(stage, "run", .22);
    const ground = lowest("HL");

    sample(stage, "run", .43);

    for (const id of [
      "FL",
      "FR",
      "HL",
      "HR"
    ]) {
      assert.ok(lowest(id) < ground - 20);
    }

    sample(stage, "run", .59);
    assert.ok(lowest("FL") > lowest("HL") + 5);
  }
});
