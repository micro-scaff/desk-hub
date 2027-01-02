/** 检查奶糖各阶段图集的共享、释放和动态网格在两个渲染入口的一致性。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import {
  readFileSync
} from "node:fs";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import raster from "@/modules/pets/renderer/canvas2d/mesh/raster";
import actions from "@/modules/pets/model/cat/actions";
import cat from "@/modules/pets/model/cat/definition";
import desktop from "@/modules/pets/model/cat/behavior/desktop";
import bonePaths from "@/modules/pets/model/cat/preview/bonePaths";
import parts from "@/modules/pets/model/cat/parts";
import profiles from "@/modules/pets/model/cat/stages/profiles";
import modelStage from "@/modules/pets/renderer/assets/modelStage";

// 只替换由 Vite 解析的资源地址，保留真实的资源缓存、图集清单和角色构造过程。
const assets = `data:text/javascript,${encodeURIComponent(`
  import { readFileSync } from "node:fs";
  export default function assets(kind, stage) {
    const age = ${JSON.stringify(cat.atlasStages)}[stage];
    const path = "src/modules/pets/model/" + kind + "/assets/" + age + "/atlas";
    const atlas = path + "/atlas.json";
    const texture = path + "/texture.webp";
    return {atlas, texture, fallback: texture, manifest: async () => JSON.parse(readFileSync(atlas, "utf8"))};
  }
`)}`;

const hooks = registerHooks({
  resolve(id, context, next) {
    const result = next(id, context);

    return result.url.endsWith("/modules/pets/renderer/assets/modelAssets.ts") ? {
      shortCircuit: true,
      url: assets
    } : result;
  }
});

const {
  default: acquire
} = await import("@/modules/pets/renderer/pixi/runtime/acquire");

const {
  default: mesh
} = await import("@/modules/pets/renderer/assets/mesh");

hooks.deregister();

test("独立阶段切换各自图集，桌面互动可映射到专属动作", () => {
  assert.deepEqual(cat.atlasStages, [
    "kitten",
    "junior",
    "adult"
  ]);

  for (const stage of [
    0,
    1,
    2
  ]) {
    assert.equal(modelStage("cat", stage), stage);
    assert.equal(modelStage("dog", stage), stage);
  }

  assert.equal(desktop.input({
    effect: "nod",
    gesture: "reach"
  }).catAction, "nuzzle");
  assert.equal(desktop.input({
    effect: "peek"
  }).catAction, "look");
  assert.equal(desktop.input({
    effect: "peek",
    gesture: "wink"
  }).catAction, undefined);
});

test("奶糖的完整动作列表在两种界面语言下均有独立名称", () => {
  assert.equal(actions.length, new Set(actions).size);

  for (const lang of [
    "zh-CN",
    "en-US"
  ]) {
    const messages = JSON.parse(readFileSync(`src/modules/pets/i18/${lang}/index.json`, "utf8"));

    const labels = actions.map(action => {
      return messages[`catAction_${action}`];
    });

    assert.ok(labels.every(Boolean));
    assert.equal(new Set(labels).size, actions.length);
  }
});

test("三阶段骨架叠层跟随四肢各段、双眼和嘴部的实际网格", () => {
  for (const stage of [
    0,
    1,
    2
  ]) {
    const state = parts({
      eyeL: 1,
      eyeR: 1,
      mouth: 0
    }, stage);

    const view = bonePaths(state);

    for (const path of Object.values(view)) {
      assert.doesNotMatch(path, /NaN|Infinity/u);
    }

    // 四肢各四个锚点，躯干和尾巴各三个。
    assert.equal(view.dots.match(/M/gu).length, 22);

    for (const id of [
      "HL",
      "HR",
      "FL",
      "FR"
    ]) {
      const joint = profiles[stage][id[0] === "F" ? "arm" : "haunch"];

      const point = state[`${id}Paw`].point(joint.toe, .45);

      assert.ok(view.lines.includes(point.map(value => {
        return value.toFixed(1);
      }).join(" ")));
    }

    for (const changed of [
      {
        eyeL: 0
      },
      {
        eyeR: 0
      },
      {
        mouth: 1
      }
    ]) {
      const next = bonePaths(parts({
        eyeL: 1,
        eyeR: 1,
        mouth: 0,
        ...changed
      }, stage));

      assert.notEqual(next.features, view.features);
      assert.equal(next.lines, view.lines);
    }
  }
});

test("同龄双视图共用解码结果，不同成长阶段的加载和释放相互独立", async t => {
  const signals = new Map();

  t.mock.method(globalThis, "fetch", async (url, options) => {
    signals.set(url, options.signal);

    return Response.json({
      url
    });
  });
  const image = Object.getOwnPropertyDescriptor(globalThis, "Image");

  Object.assign(globalThis, {
    Image: class {
      naturalWidth = 2048;

      naturalHeight = 2048;

      decode = t.mock.fn();
    }
  });
  t.after(() => {
    if (image) {
      Object.defineProperty(globalThis, "Image", image);
    } else {
      delete globalThis.Image;
    }
  });
  const garden = acquire("cat", 0);

  const desktop = acquire("cat", 0);

  const adult = acquire("cat", 2);

  assert.equal(garden.promise, desktop.promise);
  assert.notEqual(adult.promise, garden.promise);
  const kitten = await garden.promise;

  const grown = await adult.promise;

  assert.match(kitten.texture.src, /cat\/assets\/kitten\/atlas\/texture\.webp$/u);
  assert.match(grown.texture.src, /cat\/assets\/adult\/atlas\/texture\.webp$/u);
  assert.equal(signals.size, 2);
  garden.release();
  garden.release();
  assert.equal(signals.get(kitten.atlas.url).aborted, false);
  desktop.release();
  assert.equal(signals.get(kitten.atlas.url).aborted, true);
  assert.equal(signals.get(grown.atlas.url).aborted, false);
  adult.release();
  assert.equal(signals.get(grown.atlas.url).aborted, true);
});

for (const stage of [
  0,
  1,
  2
]) {
  test(`奶糖阶段 ${stage} 的二维降级与主模型持续同步动作、调试参数及朝向`, async t => {
    const {
      default: createCharacter
    } = await import("@/modules/pets/model/rig/createCharacter");

    const dir = `src/modules/pets/model/cat/assets/${cat.atlasStages[stage]}/atlas`;

    const atlas = JSON.parse(readFileSync(`${dir}/atlas.json`, "utf8"));

    const primary = createCharacter("cat", stage, atlas);

    const fallback = await mesh("cat", stage);

    assert.equal(fallback.texture, `${dir}/texture.webp`);
    assert.deepEqual(fallback.indices, primary.indices);
    assert.ok(primary.indices.length > 0);
    const {
      data, info
    } = await sharp(fallback.texture).raw().toBuffer({
      resolveWithObject: true
    });

    assert.equal(info.width, 2048);
    assert.equal(info.height, 2048);
    assert.equal(info.channels, 4);
    const draw = raster(fallback, {
      data,
      width: info.width,
      height: info.height
    });

    const side = 96;

    const surface = new Uint8ClampedArray(side * side * 4);

    const inspect = t.mock.fn();

    let previous;

    for (const controls of [
      {},
      {
        catDebug: {
          head: .4,
          tail: .8
        }
      },
      {
        catAction: "walk",
        facing: "left"
      }
    ]) {
      const input = {
        kind: "cat",
        stage,
        pose: "idle",
        scene: "garden",
        ...controls
      };

      primary.advance({
        ...input,
        onCatFrame: inspect
      }, .08);
      fallback.advance(input, .08);
      const [
        state
      ] = inspect.mock.calls.at(-1).arguments;

      const [
        x,
        y
      ] = state.shade.point(0, 0);

      assert.equal(primary.vertices[0], input.facing === "left" ? 256 - x : x);
      assert.equal(primary.vertices[1], y);
      assert.ok(primary.vertices.every(value => {
        return Number.isFinite(value);
      }));
      assert.deepEqual(fallback.vertices, primary.vertices);
      draw(surface, side);
      const visible = surface.filter((value, i) => {
        return i % 4 === 3 && value > 24;
      }).length;

      assert.ok(visible > side * side * .1 && visible < side * side * .85);
      assert.notDeepEqual(surface, previous);
      previous = new Uint8ClampedArray(surface);
    }

    assert.equal(inspect.mock.callCount(), 3);
  });
}
