/** 用真实奶糖图集检查连续肢体的共享边界、着地高度和强弯曲下的蒙皮朝向。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import animator from "@/modules/pets/model/cat/animator";
import parts from "@/modules/pets/model/cat/parts";
import profiles from "@/modules/pets/model/cat/stages/profiles";
import createRig from "@/modules/pets/model/rig/createRig";

import petAtlas from "./helpers/petAtlas.mjs";

const feet = [
  "FR",
  "FL",
  "HR",
  "HL"
];

/**
 * 读取实际网格中重心落在可见绒毛内的三角形，跳过整腿原画的透明边框。
 * @param rig 装配后的模型网格。
 * @param stage 当前年龄。
 * @returns 用于检验蒙皮方向的顶点索引。
 */
async function triangles(rig, stage) {
  const {
    atlas, texture
  } = petAtlas("cat", stage);

  const alpha = await sharp(texture).extractChannel("alpha").raw().toBuffer();

  const {
    vertices, indices, ranges
  } = rig;

  const legs = ranges.filter(layer => {
    return (/^(?:FR|FL|HR|HL)(?:Upper|Lower|Sock|Paw)$/u).test(layer.id);
  });

  const points = [];

  for (let i = 0; i < indices.length; i += 3) {
    const owner = legs.find(layer => {
      return layer.offset <= indices[i] && layer.offset + layer.count > indices[i];
    });

    if (owner) {
      const a = 8 * indices[i];

      const b = 8 * indices[i + 1];

      const c = 8 * indices[i + 2];

      const u = Math.floor((vertices[a + 2] + vertices[b + 2] + vertices[c + 2]) * atlas.size / 3);

      const v = Math.floor((vertices[a + 3] + vertices[b + 3] + vertices[c + 3]) * atlas.size / 3);

      if (alpha[v * atlas.size + u] > 96) {
        points.push({
          a,
          b,
          c,
          id: owner.id
        });
      }
    }
  }

  return points;
}

for (const [
  stage,
  spec
] of profiles.entries()) {
  test(`阶段 ${stage} 的四段毛色使用连续网格，待机接地脚保持相同纵深`, () => {
    const input = {
      kind: "cat",
      scene: "desktop",
      stage,
      pose: "idle",
      catAction: "idle"
    };

    const motion = animator().advance(input, 0);

    const model = parts(motion, stage);

    for (const id of feet) {
      const slices = [
        model[`${id}Upper`],
        model[`${id}Lower`],
        model[`${id}Sock`],
        model[`${id}Paw`]
      ];

      for (let i = 1; i < slices.length; i++) {
        const next = slices[i];

        const prev = slices[i - 1];

        assert.equal(prev.columns, next.columns);

        for (let col = 0; col <= next.columns; col++) {
          const u = col / next.columns;

          assert.deepEqual(prev.point(u, 1), next.point(u, 0));
        }
      }

      const joint = id.startsWith("F") ? spec.arm : spec.haunch;

      const sole = slices[3].point(joint.toe, (joint.sole - .8) / .2);

      const lift = motion[`ParamLift${id}`];

      if (lift === 0) {
        assert.ok(Math.abs(sole[1] - (id.endsWith("R") ? 231 : 227.5)) < 1e-7);
      } else {
        assert.ok(sole[1] < 231 - lift + 1);
      }
    }
  });

  test(`阶段 ${stage} 的可见腿部网格在迈步、抓耳、翻身和挣扎时没有反向折叠`, async () => {
    const {
      atlas
    } = petAtlas("cat", stage);

    const rig = createRig("cat", atlas, stage);

    const mesh = await triangles(rig, stage);

    const v = rig.vertices;

    assert.ok(mesh.length > 100);

    for (const catAction of [
      "walk",
      "stroll",
      "stalk",
      "trot",
      "run",
      "turn",
      "struggle",
      "wash",
      "scratch",
      "lick",
      "roll"
    ]) {
      const actor = animator();

      const input = {
        kind: "cat",
        pose: "idle",
        scene: "garden",
        stage,
        catAction
      };

      for (let i = 0; i < 108; i++) {
        const frame = actor.advance(input, .04);

        const sign = frame.turn > .5 ? -1 : 1;

        rig.update(frame, undefined, false);

        for (const {
          a, b, c, id
        } of mesh) {
          const cross = (v[b] - v[a]) * (v[c + 1] - v[a + 1]) - (v[b + 1] - v[a + 1]) * (v[c] - v[a]);

          if (sign * cross <= 0 || !Number.isFinite(cross)) {
            assert.fail(`${catAction} 第 ${i} 帧 ${id} 网格翻折，面积 ${cross / 2}`);
          }
        }
      }
    }
  });
}
