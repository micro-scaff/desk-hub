/** 奶糖独立手绘图集的装配、可染区域和跨动作测试。 */
import assert from "node:assert/strict";
import test from "node:test";

import actions from "@/modules/pets/model/cat/actions";
import palette from "@/modules/pets/model/cat/appearance/palette";
import parts from "@/modules/pets/model/cat/parts";
import createCharacter from "@/modules/pets/model/rig/createCharacter";
import preset from "@/modules/pets/species/preset";

import petAtlas from "./helpers/petAtlas.mjs";

test("三套奶糖图集分别通过网格装配，全部动作均可中断，镜像后不丢失可见部件", () => {
  for(const stage of [
    0,
    1,
    2
  ]) {
    const {
      atlas
    } = petAtlas("cat", stage);

    const actor = createCharacter("cat", stage, atlas);

    for (const catAction of actions) {
      const input = {
        kind: "cat",
        stage,
        scene: "desktop",
        pose: "idle",
        catAction
      };

      actor.advance(input, .09);
      actor.advance(input, 1.4);
      const before = [
        ...actor.vertices
      ];

      actor.advance({
        ...input,
        facing: "left"
      }, 0);
      assert.ok(actor.vertices.every(v => {
        return Number.isFinite(v);
      }));

      for (let i = 0;i < before.length;i += 8) {
        if (before[i + 7] > .01) {
          assert.ok(Math.abs(before[i] + actor.vertices[i] - 256) < .001, `${stage} ${catAction}`);
        }
      }
    }
  }
});

test("毛色、虹膜与花纹独立变化，保留白色爪尖和瞳孔的亮度", () => {
  const ids = [
    "faceDye",
    "eye0",
    "pupil0",
    "FRPaw",
    "spots"
  ];

  const initial = preset("cat");

  const selected = {
    ...initial,
    base: "#99aabb",
    eyes: "#626088",
    pattern: "spots"
  };

  const source = palette(initial, ids);

  const result = palette(selected, ids);

  assert.notDeepEqual(source.colors.slice(0, 3), result.colors.slice(0, 3));
  assert.notDeepEqual(source.colors.slice(4, 7), result.colors.slice(4, 7));
  assert.deepEqual(source.colors.slice(8, 16), result.colors.slice(8, 16));
  const detail = parts(result.parameters, 1);

  assert.equal(detail.spots.alpha, initial.intensity / 100);
  assert.equal(detail.faceDye.alpha, 1);
  assert.equal(detail.patch.alpha, 0);
  const next = parts(palette({
    ...selected,
    seed: initial.seed + 1
  }, ids).parameters, 1);

  assert.notDeepEqual(detail.spots.point(.5, .5), next.spots.point(.5, .5));
});
