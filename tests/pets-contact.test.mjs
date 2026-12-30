import assert from "node:assert/strict";
import test from "node:test";

import inspect from "./helpers/inspectPet.mjs";

for (const kind of [
  "cat",
  "dog"
]) {
  test(`${kind} 舌尖越过碗沿接触食物，吞咽时收回；起跳时能接到各自的玩具`, async () => {
    const {
      sample, mask, layers
    } = await inspect(kind);

    assert.ok(layers.get("Bowl").offset < layers.get("Tongue").offset);

    for (const stage of [
      0,
      1,
      2
    ]) {
      for (const time of [
        0,
        0.8,
        1.6
      ]) {
        sample(stage, "feed", time);
        const overlap = mask("Tongue").intersection(mask("Bowl"));

        assert.ok([
          ...overlap
        ].some(i => {
          return Math.floor(i / 256) >= 208 && Math.abs(i % 256 - 134) < 35;
        }));
      }

      sample(stage, "feed", 2.4);
      assert.equal(mask("Tongue").size, 0);

      for (const time of [
        0.37,
        0.42,
        0.47,
        1.92
      ]) {
        sample(stage, "play", time);
        const overlap = kind === "cat" ? mask("Paws_FootFrontFR", "PawLightFrontFR").intersection(mask("Ball")) : mask("Mouth").intersection(mask("Disc"));

        assert.equal(overlap.size > 0, time < 1.92, `${kind} ${stage} ${time}`);
      }
    }
  });
}

for (const kind of [
  "turtle",
  "parrot"
]) {
  test(`${kind} 玩具接触后分离，玩耍和进食时不会遮挡眼睛`, async () => {
    const {
      sample, mask
    } = await inspect(kind);

    const bird = kind === "parrot";

    for (const stage of [
      0,
      1,
      2
    ]) {
      const contact = new Set();

      for (let step = 0; step < 24; step++) {
        sample(stage, "play", step / 24);
        const toy = mask(bird ? "Bell" : "Ball");

        const target = bird ? mask("Base_WingR", "Tip_PrimaryR", "FeathersR") : mask("Base_Head");

        contact.add(!toy.isDisjointFrom(target));
        assert.ok(toy.isDisjointFrom(mask("Eyes_IrisR", "Eyes_IrisL")));

        sample(stage, "feed", step / 24);
        const food = mask(bird ? "Seeds" : "Lettuce");

        assert.ok(food.isDisjointFrom(mask("Eyes_IrisR", "Eyes_IrisL")));
      }

      assert.equal(contact.size, 2, `${kind} ${stage}`);

      if (bird) {
        sample(stage, "feed", .1);
        assert.ok(mask("Grain").size > 0);
        sample(stage, "feed", .4);
        assert.equal(mask("Grain").size, 0);
      }
    }
  });
}

for (const kind of [
  "rabbit",
  "hamster",
  "guinea-pig",
  "chinchilla"
]) {
  test(`${kind} 跑动时远侧脚在身体后方，吞咽时双爪和食物一起离开嘴边`, async () => {
    const {
      sample, mask, layers
    } = await inspect(kind);

    function height(id) {
      const pixels = mask(id);

      assert.ok(pixels.size > 0, id);
      let total = 0;

      for (const i of pixels) {
        total += Math.floor(i / 256);
      }

      return total / pixels.size;
    }

    for (const stage of [
      0,
      1,
      2
    ]) {
      sample(stage, "run", .2);

      for (const id of [
        "HR",
        "FR"
      ]) {
        const foot = `Paws_Foot${id}`;

        assert.ok(layers.get(foot).offset < layers.get("Base_Body").offset);
        assert.ok(mask(foot).size > 0);
        assert.equal(mask(`Paws_FootFront${id}`).size, 0);
      }

      const hands = [
        "Treat",
        "Paws_FootFL",
        "Paws_FootFrontFR"
      ];

      sample(stage, "feed", .15);
      const bite = hands.map(id => {
        return height(id) - height("Nose_Button");
      });

      sample(stage, "feed", 2.45);
      const nose = height("Nose_Button");

      for (const [
        i,
        id
      ] of hands.entries()) {
        assert.ok(height(id) - nose > bite[i] + 9, `${kind} ${stage} ${id}`);
      }
    }
  });
}

test("狗狗衔飞盘时边缘贴嘴，落地摆头不遮眼，进食抬头能看见嘴边的犬粮", async () => {
  const {
    sample, mask
  } = await inspect("dog");

  for (const stage of [
    0,
    1,
    2
  ]) {
    for (let frame = 0;frame < 48;frame++) {
      const time = frame / 24;

      sample(stage, "play", time);
      const disc = mask("Disc");

      assert.ok(disc.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));

      if (time >= .42 && time <= 1.43) {
        assert.ok(!disc.isDisjointFrom(mask("Mouth")));
      }
    }

    sample(stage, "feed", .4);
    assert.ok(!mask("Kibble").isDisjointFrom(mask("Mouth")));
    sample(stage, "feed", 2.45);
    assert.equal(mask("Kibble").size, 0);
  }
});

for (const kind of [
  "hedgehog",
  "capybara"
]) {
  test(`${kind} 食物到嘴后收回，互动道具跟随口鼻或头顶，休息时收拢`, async () => {
    const {
      sample, mask
    } = await inspect(kind);

    for (const stage of [
      0,
      1,
      2
    ]) {
      sample(stage, "feed", 0);
      assert.ok(!mask("Mouth").isDisjointFrom(mask("Treat")));
      sample(stage, "feed", 2.45);
      assert.equal(mask("Mouth").size, 0);
      const contact = new Set();

      const hedgehog = kind === "hedgehog";

      for(let frame = 0;frame < 24;frame++) {
        sample(stage, "play", frame / 24);
        const prop = mask(hedgehog ? "Chestnut" : "Yuzu");

        assert.ok(prop.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));
        contact.add(!prop.isDisjointFrom(mask(hedgehog ? "Chest_Snout" : "Base_Head")));
      }

      assert.ok(contact.has(true));
      assert.equal(contact.has(false), hedgehog);
      sample(stage, "rest", 1.1);
      assert.equal(mask("Eyes_IrisL", "Eyes_IrisR").size, 0);

      if(hedgehog) {
        assert.equal(mask("Paws_FootFL", "Paws_FootHL").size, 0);
        assert.ok(mask("Base_Quills").size > mask("Base_Head").size * 2);
      }else {
        assert.equal(mask("Tub", "Foam", "Yuzu").size, 0);
      }
    }
  });
}
