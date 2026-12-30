import sharp from "sharp";

import assert from "node:assert/strict";
import {
  readFileSync
} from "node:fs";
import test from "node:test";

import actor from "@/modules/pets/pixi/motion/actor";
import createRig from "@/modules/pets/pixi/rig/createRig";
import schema from "@/shared/avatar/config";
import raster from "@/shared/avatar2d/mesh/raster";

/**
 * 从实际打包纹理单独投影图层，以透明度判断接触，避免空白边框也算作命中。
 * @param kind 要检查的物种。
 * @returns 控制姿态、图层取样和查询绘制次序的方法。
 */
async function inspect(kind) {
  const folder = `src/modules/pets/assets/${kind}`;

  const manifest = JSON.parse(readFileSync(`${folder}/atlas.json`, "utf8"));

  const rig = createRig(kind, manifest);

  const coat = schema.defaults(kind);

  const data = await sharp(`${folder}/texture.png`).ensureAlpha().raw().toBuffer();

  const draw = raster(rig, {
    data,
    width: manifest.size,
    height: manifest.size
  });

  const pixels = new Uint8ClampedArray(256 * 256 * 4);

  const layers = new Map(rig.ranges.map(range => {
    return [
      range.id,
      range
    ];
  }));

  return {
    layers,
    sample(stage, pose, time) {
      const driver = actor();

      const input = {
        kind,
        pose,
        stage,
        scene: "garden"
      };

      driver.advance(input, 0);
      rig.update(driver.advance(input, time), coat, false);
    },
    mask(...names) {
      for (const id of names) {
        assert.ok(layers.has(id), id);
      }

      const source = rig.vertices;

      const original = [
        ...source
      ];

      for (const {
        id, offset, count
      } of rig.ranges) {
        if (!names.includes(id)) {
          for (let i = offset; i < offset + count; i++) {
            source[i * 8 + 7] = 0;
          }
        }
      }

      draw(pixels, 256);
      source.set(original);
      const visible = new Set();

      for (let i = 3; i < pixels.length; i += 4) {
        if (pixels[i] >= 96) {
          visible.add((i - 3) / 4);
        }
      }

      return visible;
    }
  };
}

for (const kind of [
  "cat",
  "dog"
]) {
  test(`${kind} 舌尖越过碗沿接触食物，吞咽时收回；低帧率下也能看清前爪拨球`, async () => {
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
        0.8
      ]) {
        sample(stage, "play", time);
        const overlap = mask("Paws_FootFR", "PawLightFR").intersection(mask("Ball"));

        assert.equal(overlap.size > 0, time < 0.8, `${kind} ${stage} ${time}`);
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
