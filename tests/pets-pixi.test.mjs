/**
 * 使用随包图集验证实际提交给 PixiJS 的交错顶点，无需创建图形上下文。
 */
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import poses from "@/modules/pets/animation/previewPoses";
import createAnimator from "@/modules/pets/animation/createAnimator";
import createRig from "@/modules/pets/model/rig/createRig";
import schema from "@/modules/pets/species/config";
import catalog from "@/modules/pets/species/catalog";
import kinds from "@/modules/pets/species/kinds";

import inspect from "./helpers/inspectPet.mjs";
import {
  guides
} from "./helpers/inspectControl.mjs";
import petAtlas from "./helpers/petAtlas.mjs";

function layer(rig, id) {
  const range = rig.ranges.find(item => {
    return item.id === id;
  });

  assert.ok(range, `缺少图层 ${id}`);

  return rig.vertices.subarray(8 * range.offset, 8 * (range.offset + range.count));
}

function hasPixels(alpha, size, frame) {
  const [
    x,
    y,
    width,
    height
  ] = frame;

  for (let row = Math.ceil(y); row < y + height; row++) {
    const offset = row * size + Math.ceil(x);

    if (
      alpha.subarray(offset, offset + Math.floor(width)).some(value => {
        return value > 0;
      })
    ) {
      return true;
    }
  }

  return false;
}

function checkMesh(rig, atlas) {
  const {
    vertices, indices, ranges
  } = rig;

  assert.ok(vertices instanceof Float32Array && indices instanceof Uint16Array);
  assert.ok(indices.length > 0 && indices.length % 3 === 0);
  assert.ok(indices.every(index => {
    return index < vertices.length / 8;
  }));
  assert.equal(ranges.length, atlas.layers.length);
  let cursor = 0;

  for (const [
    i,
    range
  ] of ranges.entries()) {
    const {
      id, frame
    } = atlas.layers[i];

    assert.equal(range.id, id);
    assert.equal(range.offset, cursor, id);
    assert.ok(range.count >= 3, id);
    cursor += range.count;

    for (let v = range.offset; v < cursor; v++) {
      const u = vertices[8 * v + 2] * atlas.size;

      const y = vertices[8 * v + 3] * atlas.size;

      assert.ok(u >= frame[0] - 0.001 && u <= frame[0] + frame[2] + 0.001, id);
      assert.ok(y >= frame[1] - 0.001 && y <= frame[1] + frame[3] + 0.001, id);
    }
  }

  assert.equal(8 * cursor, vertices.length);
}

for (const kind of kinds) {
  const {
    skeleton, motion, regions
  } = catalog[kind];

  const companion = skeleton === "dog";

  const bird = skeleton === "parrot";

  const turtle = skeleton === "turtle";

  const biped = [
    "chick",
    "duck",
    "penguin"
  ].includes(kind);

  const dish = {
    cat: "food",
    dog: "Bowl",
    parrot: "Seeds",
    turtle: "Lettuce"
  }[motion.feed] ?? "Treat";

  const toy = {
    cat: "ball",
    dog: "Disc",
    rabbit: "WillowRing",
    hamster: "Wheel",
    "guinea-pig": "Daisy",
    chinchilla: "SandBath",
    parrot: "Bell",
    turtle: "Ball",
    hedgehog: "Chestnut",
    ferret: "Bag",
    squirrel: "PineCone",
    "sugar-glider": "Star",
    duck: "Bubble",
    chick: "Butterfly",
    fox: "Leaf",
    "red-panda": "Plush",
    capybara: "Tub",
    penguin: "Snowball",
    snake: "Pinwheel"
  }[motion.play];

  const {
    atlas, texture: source, fallback: light
  } = petAtlas(kind, 0);

  const feline = kind === "cat";

  const coat = Object.freeze(schema.defaults(kind));

  const input = {
    kind,
    scene: "desktop",
    stage: 0,
    pose: "idle"
  };

  const idle = createAnimator(kind).advance(input, 0);

  test(`${kind} 的离线图集包含完整透明分层，网格顺序、索引及纹理坐标与清单一致`, async () => {
    const texture = sharp(source);

    const {
      width, height, hasAlpha
    } = await texture.metadata();

    assert.equal(atlas.kind, kind);
    assert.equal(atlas.size, 2048);
    assert.ok(hasAlpha && width === atlas.size && height === atlas.size);
    const alpha = await texture.extractChannel("alpha").raw().toBuffer();

    for (const {
      id, frame
    } of atlas.layers) {
      assert.ok(hasPixels(alpha, width, frame), id);
    }

    const rig = createRig(kind, atlas, 0);

    rig.update(idle, coat, false);
    checkMesh(rig, atlas);

    if (light) {
      const fallback = await sharp(light).metadata();

      assert.ok(fallback.hasAlpha && fallback.width === atlas.size / 2 && fallback.height === atlas.size / 2);
    }
  });

  test(`${kind} 在创建网格前拒绝错误物种、空清单以及越界和重复的图层`, () => {
    const outside = structuredClone(atlas);

    outside.layers[0].frame[0] = atlas.size;
    const duplicate = structuredClone(atlas);

    duplicate.layers[1].id = duplicate.layers[0].id;

    for (const invalid of [
      null,
      {
        ...atlas,
        kind: kind === "cat" ? "dog" : "cat"
      },
      {
        ...atlas,
        layers: []
      },
      outside,
      duplicate
    ]) {
      assert.throws(() => {
        createRig(kind, invalid, 0);
      });
    }
  });

  test(`${kind} 镜像只翻转可见部件的横坐标，隐藏部件收拢且绘制缓冲区复用`, () => {
    const rig = createRig(kind, atlas, 0);

    const {
      vertices, indices
    } = rig;

    rig.update(idle, coat, false);
    const right = new Float32Array(vertices);

    rig.update(idle, coat, true);
    assert.equal(rig.vertices, vertices);
    assert.equal(rig.indices, indices);

    for (let pos = 0; pos < vertices.length; pos += 8) {
      if (right[pos + 7] > 0) {
        assert.ok(Math.abs(vertices[pos] + right[pos] - 256) < 0.001);
      } else {
        assert.ok(vertices[pos] === 0 && right[pos] === 0 && right[pos + 1] === 0);
      }

      for (let j = 1; j < 8; j++) {
        assert.equal(vertices[pos + j], right[pos + j]);
      }
    }
  });

  test(`${kind} 的七种动作均驱动网格和对应道具，检查三阶段头部比例变化`, () => {
    const rig = createRig(kind, atlas, 0);

    for (const pose of poses) {
      const {
        advance
      } = createAnimator(kind);

      const props = {
        ...input,
        pose
      };

      rig.update(advance(props, 0), coat, false);
      const start = new Float32Array(rig.vertices);

      rig.update(advance(props, 0.37), coat, false);
      assert.ok(
          rig.vertices.every(value => {
            return Number.isFinite(value);
          }),
          pose
      );
      assert.notDeepEqual(rig.vertices, start, pose);
      assert.equal(layer(rig, dish)[7] > 0, pose === "feed");
      assert.equal(layer(rig, toy)[7] > 0, pose === "play");
    }

    if (feline) {
      return;
    }

    const heads = new Set();

    for (let stage = 0; stage < 3; stage++) {
      const current = createRig(kind, petAtlas(kind, stage).atlas, stage);

      current.update(
          createAnimator(kind).advance(
              {
                ...input,
                stage
              },
              0
          ),
          coat,
          false
      );
      const x = layer(current, "Base_Head").filter((_value, i) => {
        return i % 8 === 0;
      });

      const width = Math.max(...x) - Math.min(...x);

      assert.ok(width > 0 && width < 256);
      heads.add(width);
    }

    assert.equal(heads.size, 3);
  });

  // 奶糖的图层名称和坐标系独立，在猫咪专项测试中验证关节、落脚和换色。
  if (feline) {
    continue;
  }

  test(`${kind} 三阶段起步、行进和停下时保持各姿势的头身比例`, async () => {
    const stages = await Promise.all([
      0,
      1,
      2
    ].map(stage => {
      return inspect(kind, stage);
    }));

    for (let stage = 0; stage < 3; stage++) {
      const {
        sample, transition, mask
      } = stages[stage];

      sample(stage, "idle", .1);
      const head = mask("Base_Head").size;

      sample(stage, "run", 0);

      const area = mask("Base_ActionRun").size;

      assert.ok(area > 0 && head > 0);

      /**
       * 独立姿势的头部画在动作曲面内，分别检查两种姿势相对于各自原始面积的变化。
       * @param label 检查的交接阶段。
       * @returns {void} 无返回值。
       */

      function checkHead(label) {
        const run = mask("Base_ActionRun").size;

        if (run > 0) {
          const ratio = run / area;

          assert.ok(ratio >= .85 && ratio <= 1.15, `${stage} ${label} 行进面积比例 ${ratio}`);
          assert.equal(mask("Base_Head").size, 0);

          return;
        }

        // 面积开方得到线性比例，转头和歪头不影响判定。
        const size = Math.sqrt(mask("Base_Head").size / head);

        assert.ok(Math.abs(size - 1) < .04, `${stage} ${label} 头部比例 ${size}`);
      }

      for (const delta of [
        .08,
        .16
      ]) {
        transition(stage, "idle", "run", .4, delta);
        checkHead("起步");
        transition(stage, "run", "idle", .4, delta);
        checkHead("停步");
      }

      for (let i = 0; i < 8; i++) {
        sample(stage, "run", motion.period * i / 8);
        checkHead(`行进第 ${i} 帧`);
        assert.ok(mask("Base_ActionRun").size > 0);
      }
    }
  });

  if (!bird && skeleton !== "snake") {
    test(`${kind} 控制骨左右漫游时每只脚掌的着地顶点均抵消路线位移`, async () => {
      const {
        rig
      } = await guides(kind, 0);

      function checkGround(left, period) {
        let turns = 0;

        const gait = {
          period,
          phase: () => {
            return turns * 2 * Math.PI;
          }
        };

        const running = {
          ...input,
          pose: "run",
          gait
        };

        const {
          advance
        } = createAnimator(kind);

        const ground = {};

        const lead = new Set();

        const feet = biped ? [
          "L",
          "R"
        ] : [
          "FL",
          "FR",
          "HL",
          "HR"
        ];

        for (let i = 0; i <= 72; i++) {
          turns = i / 72;
          const frame = advance(running, 0.04);

          rig.update(frame, coat, left);
          const x = {};

          for (const id of feet) {
            const foot = layer(rig, `Paws_Foot${id}`);

            // 龟足和鸟类脚掌采用连续弯曲网格，最末一行是接地脚趾。
            const horizontal = foot[turtle || biped ? foot.length - 8 : 0];

            x[id] = horizontal;

            if (frame[`ParamLift${id}`] > 0) {
              ground[id] = undefined;
            } else {
              const world = horizontal + (left ? -1 : 1) * turns * 256 * 0.6;

              ground[id] ??= world;
              assert.ok(Math.abs(world - ground[id]) < 0.0001, id);
            }
          }

          if (!biped) {
            assert.ok(Math.abs(x.FL - x.HL) > 29 && Math.abs(x.FR - x.HR) > 29);
          }

          // 检查脚趾实际投影。左右腿即使轮流抬起，也可能始终是同一只脚在前。
          if (biped || turtle) {
            for (const id of feet) {
              const other = id.endsWith("L") ? "R" : "L";

              if (x[id] - x[id.slice(0, -1) + other] > 8) {
                lead.add(id);
              }
            }
          }
        }

        if (biped || turtle) {
          assert.equal(lead.size, feet.length, `${period} 左右脚未交替越过`);
        }
      }

      for (const period of [
        390,
        660,
        940
      ]) {
        checkGround(false, period);
        checkGround(true, period);
      }
    });

  }

  if (companion) {
    test(`${kind} 控制骨伸展时后脚踩稳，双前爪前伸，胸口和头向地面压低`, async () => {
      const {
        rig
      } = await guides(kind, 0);

      const {
        advance
      } = createAnimator(kind);

      const props = {
        ...input,
        pose: "stretch"
      };

      const snapshot = delta => {
        rig.update(advance(props, delta), coat, false);
        const feet = [
          "FL",
          "FR",
          "HL",
          "HR"
        ].map(id => {
          return [
            ...layer(rig, `Paws_Foot${id}`)
          ];
        });

        return {
          feet,
          head: layer(rig, "Nose_Button")[1],
          chest: layer(rig, "Chest_Bib")[1]
        };
      };

      const begin = snapshot(0);

      const low = snapshot(1.5);

      assert.deepEqual(low.feet.slice(2), begin.feet.slice(2));
      assert.ok(low.feet[0][0] > begin.feet[0][0] + 20 && low.feet[1][0] > begin.feet[1][0] + 20);
      assert.ok(low.head > begin.head + 20 && low.chest > begin.chest);
    });

    test(`${kind} 腾空时宠物和玩具的投影留在地面，落地时投影加深`, () => {
      const rig = createRig(kind, atlas, 0);

      const play = {
        ...input,
        pose: "play"
      };

      const animation = createAnimator(kind);

      function shadows(delta) {
        rig.update(animation.advance(play, delta), coat, false);

        return [
          "Shadow",
          "BallShadow"
        ].map(id => {
          const vertices = layer(rig, id);

          return {
            opacity: vertices[7],
            center: (vertices[1] + vertices[17]) / 2
          };
        });
      }

      animation.advance(play, 0);
      const air = shadows(0.42);

      const ground = shadows(0.5);

      for (const [
        index,
        shadow
      ] of air.entries()) {
        assert.ok(shadow.opacity > 0 && shadow.opacity < ground[index].opacity);
        assert.ok(Math.abs(ground[index].center - shadow.center) < 1);
      }

      rig.update(idle, coat, false);
      assert.equal(layer(rig, "BallShadow")[7], 0);
    });

  }

  test(`${kind} 的分区染色只更新目标图层，关闭局部颜色后沿用底毛`, () => {
    const rig = createRig(kind, atlas, 0);

    const colors = {
      ...coat,
      pattern: "stripes"
    };

    for (const key of [
      "base",
      "eyes",
      "nose",
      "ink",
      "chest",
      "belly",
      "paws",
      "tip"
    ]) {
      if (regions[key] === false) {
        continue;
      }

      rig.update(
          idle,
          {
            ...colors,
            [key]: "#0f1234"
          },
          false
      );
      let affected = 0;

      for (const {
        id, offset
      } of rig.ranges) {
        const pos = 8 * offset;

        if (rig.vertices[pos + 7] > 0) {
          const changed = rig.vertices[pos + 4] !== 1;

          assert.equal(changed, id.toLowerCase().startsWith(`${key}_`), id);
          affected += Number(changed);
        }
      }

      assert.ok(affected > 0, key);
    }

    rig.update(
        idle,
        {
          ...coat,
          paws: ""
        },
        false
    );
    const foot = atlas.layers.find(part => {
      return part.dye === "paws";
    }).id;

    const paw = new Float32Array(layer(rig, foot));

    rig.update(
        idle,
        {
          ...coat,
          paws: coat.base
        },
        false
    );
    assert.deepEqual(layer(rig, foot), paw);
  });

  test(`${kind} 按种子复现局部斑点，深浅、纯色和蓬松开关独立生效`, () => {
    const rig = createRig(kind, atlas, 0);

    const prefix = "Ink_";

    const spots = {
      ...coat,
      pattern: "spots",
      intensity: 32,
      seed: 741
    };

    rig.update(idle, spots, false);
    const mark = new Float32Array(layer(rig, `${prefix}Spots`));

    const snapshot = new Float32Array(rig.vertices);

    assert.ok(Math.abs(mark[7] - 0.32) < 1e-5);
    assert.equal(layer(rig, `${prefix}Stripes`)[7], 0);
    rig.update(
        idle,
        {
          ...spots,
          seed: 1
        },
        false
    );
    assert.notDeepEqual(layer(rig, `${prefix}Spots`), mark);
    rig.update(
        idle,
        {
          ...spots,
          pattern: "plain"
        },
        false
    );
    assert.equal(layer(rig, `${prefix}Spots`)[7], 0);
    rig.update(
        idle,
        {
          ...spots,
          fluffy: !spots.fluffy
        },
        false
    );

    if (regions.fluffy === false) {
      assert.deepEqual(rig.vertices, snapshot);
    } else {
      assert.notDeepEqual(rig.vertices, snapshot);
    }

    rig.update(idle, structuredClone(spots), false);
    assert.deepEqual(rig.vertices, snapshot);
  });
}
