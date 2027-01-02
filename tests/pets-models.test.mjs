/** 从正式清单、动作时钟及庭院巡演入口验证物种切换和分龄渲染。 */
import assert from "node:assert/strict";
import {
  readFileSync
} from "node:fs";
import test from "node:test";

import actions from "@/modules/pets/animation/actions";
import createAnimator from "@/modules/pets/animation/createAnimator";
import profiles from "@/modules/pets/garden/preview/profiles";
import tourStep from "@/modules/pets/garden/preview/tourStep";
import registry from "@/modules/pets/model/registry";
import create from "@/modules/pets/model/rig/createCharacter";
import catalog from "@/modules/pets/species/catalog";
import kinds from "@/modules/pets/species/kinds";
import preset from "@/modules/pets/species/preset";

import petAtlas from "./helpers/petAtlas.mjs";

test("每个物种有独立控制器和关节装配，庭院逐项播放并忽略过期的计时回调", () => {
  const labels = [
    "zh-CN",
    "en-US"
  ].map(lang => {
    return JSON.parse(readFileSync(`src/modules/pets/i18/${lang}/index.json`, "utf8"));
  });

  const models = kinds.map(kind => {
    return registry(kind);
  });

  for (const name of [
    "animator",
    "parts",
    "palette"
  ]) {
    assert.equal(new Set(models.map(model => {
      return model[name];
    })).size, kinds.length, name);
  }

  for (const kind of kinds) {
    assert.equal(catalog[kind].skeleton, kind);

    for (const stage of [
      0,
      1,
      2
    ]) {
      let current = {
        stage,
        action: "idle",
        tour: true,
        actual: false
      };

      for (const action of actions) {
        const key = profiles[kind]?.labels[action]?.slice(5) ?? `catAction_${action}`;

        for (const dictionary of labels) {
          assert.ok(dictionary[key]?.trim(), `${kind} ${action}`);
        }

        assert.equal(current.action, action, kind);
        const step = tourStep(kind, current);

        assert.ok(step.delay >= 1500 && step.delay <= 9000, `${kind} ${action}`);
        const manual = {
          ...current,
          tour: false
        };

        assert.equal(step.advance(manual), manual);
        assert.equal(step.advance(undefined), undefined);
        current = step.advance(current);
      }

      assert.equal(current.action, "idle", kind);
    }
  }
});

/**
 * 同一采样时刻切换动作时，仍可见的图层应保持原位。
 * @param before 上个动作的末帧顶点。
 * @param after 新动作的首帧顶点。
 * @param label 阶段与目标动作。
 * @returns {void} 无返回值。
 */
function checkTransition(before, after, label) {
  for (let point = 0; point < before.length; point += 8) {
    if (Math.min(before[point + 7], after[point + 7]) <= .15) {
      continue;
    }

    const drift = Math.hypot(after[point] - before[point], after[point + 1] - before[point + 1]);

    assert.ok(drift < .1, `${label} 时瞬移 ${drift}`);
  }
}

for (const kind of Object.keys(profiles)) {
  test(`${kind} 的三个年龄各用独立纹理，逐项换色、镜像、切换和暂停后仍能绘制`, () => {
    const artwork = [];

    for (const stage of [
      0,
      1,
      2
    ]) {
      const {
        atlas, texture
      } = petAtlas(kind, stage);

      assert.equal(atlas.stage, stage);
      assert.throws(() => {
        create(kind, (stage + 1) % 3, atlas);
      }, /图集不匹配/u);
      const data = readFileSync(texture);

      assert.ok(artwork.every(other => {
        return !data.equals(other);
      }));
      artwork.push(data);
      const mesh = create(kind, stage, atlas);

      const clock = createAnimator(kind);

      const continuous = create(kind, stage, atlas);

      const coat = preset(kind);

      for (const [
        index,
        action
      ] of actions.entries()) {
        const input = {
          kind,
          stage,
          scene: "garden",
          pose: "idle",
          action,
          parameters: preset(kind, index % 4),
          facing: index % 2 ? "left" : "right"
        };

        // 固定朝向和毛色，单独检查切换的第一帧有没有骨骼跳位。
        const next = {
          ...input,
          parameters: coat,
          facing: "right"
        };

        const before = new Float32Array(continuous.vertices);

        continuous.advance(next, 0);

        if (index > 0) {
          checkTransition(before, continuous.vertices, `${stage} 切换至 ${action}`);
        }

        continuous.advance(next, .25);
        continuous.advance(next, .76);

        for (const delta of [
          0,
          .08,
          .15,
          .55
        ]) {
          mesh.advance(input, delta);
          const frame = clock.advance(input, delta);

          assert.equal(frame.ParamFeed * frame.ParamPlay, 0, action);
          assert.ok(mesh.vertices.every(value => {
            return Number.isFinite(value);
          }), action);
        }

        const reduced = {
          ...input,
          reduced: true
        };

        mesh.advance(reduced, 0);
        const still = new Float32Array(mesh.vertices);

        mesh.advance(reduced, 4);
        assert.deepEqual(mesh.vertices, still, action);
      }
    }
  });
}
