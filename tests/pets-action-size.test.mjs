/**
 * 用真实分龄图集对照静态原画、待机分件和动作补绘的可见面积，检查换姿势时的体型与边距。
 */
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import createAnimator from "@/modules/pets/animation/createAnimator";
import createRig from "@/modules/pets/model/rig/createRig";
import rollPeriod from "@/modules/pets/model/rig/roll/rollPeriod";
import raster from "@/modules/pets/renderer/canvas2d/mesh/raster";
import catalog from "@/modules/pets/species/catalog";
import kinds from "@/modules/pets/species/kinds";
import preset from "@/modules/pets/species/preset";

import petAtlas from "./helpers/petAtlas.mjs";

const side = 128;

/**
 * 统计可见实体，忽略半透明毛边和地面阴影，避免把原画中的空白当作身体。
 * @param pixels 同一画幅的 RGBA 像素。
 * @param label 物种、年龄、姿势和采样序号。
 * @returns 透明度不低于 96 的像素数。
 */
function area(pixels, label) {
  let visible = 0;

  for (let i = 0; i < side * side; i++) {
    if (pixels[4 * i + 3] < 96) {
      continue;
    }

    const x = i % side;

    if (i < side || i >= side * (side - 1) || x === 0 || x === side - 1) {
      assert.fail(`${label} 触边`);
    }

    visible++;
  }

  assert.ok(visible > 0, `${label} 主体消失`);

  return visible;
}

for (const kind of kinds) {

  // 猫咪使用独立骨架，没有这四套动作补绘。
  if (kind === "cat") {
    continue;
  }

  const stages = catalog[kind].atlasStages;

  for (const [
    stage,
    age
  ] of stages.entries()) {
    const label = `${kind}/${age}`;

    test(`${label} 静态、待机及四种动作保持相近体型并留有边距`, async () => {
      const {
        atlas, fallback, preview
      } = petAtlas(kind, stage);

      const rig = createRig(kind, atlas, stage);

      const coat = preset(kind);

      const shadow = rig.ranges.find(part => {
        return part.id === "Shadow";
      });

      const {
        data, info
      } = await sharp(fallback).ensureAlpha().raw().toBuffer({
        resolveWithObject: true
      });

      const draw = raster(rig, {
        data,
        width: info.width,
        height: info.height
      });

      const pixels = new Uint8ClampedArray(side * side * 4);

      /**
       * 同一姿势分时采样，取中位数，允许蓄力、落地和呼吸短暂改变轮廓。
       * @param action 庭院试播动作，省略时采样普通待机。roaming 模拟蓬松外观的桌面慢走。
       * @param duration 采样时长，单位为秒。
       * @param count 取样帧数，使用奇数方便确定中位数。
       * @returns 去掉地面阴影后的可见面积中位数。
       */
      function sample(action, duration, count = 5) {
        const driver = createAnimator(kind);

        const roaming = action === "roaming";

        const appearance = roaming ? {
          ...coat,
          fluffy: true
        } : coat;

        let angle = 0;

        const input = {
          kind,
          stage,
          scene: roaming ? "desktop" : "garden",
          pose: roaming ? "run" : "idle",
          action: roaming ? undefined : action,
          gait: roaming ? {
            initialPeriod: duration * 1000,
            period: duration * 1000,
            phase: () => {
              return angle;
            }
          } : undefined
        };

        const sizes = [];

        for (let i = 0; i < count; i++) {
          angle = 2 * Math.PI * i / count;
          rig.update(driver.advance(input, i === 0 ? 0 : duration / count), appearance, false);

          for (let j = shadow.offset; j < shadow.offset + shadow.count; j++) {
            rig.vertices[8 * j + 7] = 0;
          }

          draw(pixels, side);
          sizes.push(area(pixels, `${label} ${action ?? "idle"} 第 ${i} 帧`));
        }

        sizes.sort((a, b) => {
          return a - b;
        });

        return sizes[Math.floor(count / 2)];
      }

      const art = await sharp(preview).resize(side).ensureAlpha().raw().toBuffer();

      const idle = sample(undefined, 2);

      const still = area(art, `${label} 静态原画`);

      assert.ok(Math.abs(idle / still - 1) < .1, `${label} 待机面积 ${idle}，静态原画 ${still}`);

      const {
        period
      } = catalog[kind].motion;

      const actions = {
        walk: sample("walk", period),
        roaming: sample("roaming", .83, 37),
        run: sample("run", period),
        sleep: sample("sleep", 3),
        roll: sample("roll", rollPeriod(kind, stage), 9)
      };

      const mismatches = [];

      for (const [
        action,
        size
      ] of Object.entries(actions)) {
        const ratio = size / idle;

        // 小蛇的两种行进补绘都保留盘身或弯曲的脊线，切换步态时应更接近待机。
        const minimum = kind === "snake" && (action === "walk" || action === "run") ? .84 : .75;

        if (ratio < minimum || ratio > 1.2) {
          mismatches.push(`${action} ${(ratio * 100).toFixed(1)}%`);
        }
      }

      assert.ok(mismatches.length === 0, `${label} 动作面积与待机的比例超出范围，${mismatches.join("、")}`);
    });
  }
}
