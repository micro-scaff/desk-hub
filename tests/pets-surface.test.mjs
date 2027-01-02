/** 检查双宠渲染的上下文复用、分帧提交和最后一次资源释放。 */
import assert from "node:assert/strict";
import test from "node:test";

import surface from "@/modules/pets/renderer/pixi/runtime/surface";
import kinds from "@/modules/pets/species/kinds";

test("桌面所有角色共用一个图形上下文，分别提交帧，最后一只关闭时才释放", t => {
  let losses = 0;

  let created = 0;

  let frame = 0;

  class Sheet {
    constructor(width, height) {
      assert.equal(width, height);
      created++;
      this.gl = {
        canvas: this,
        isContextLost: () => {
          return false;
        },
        getExtension: () => {
          return {
            loseContext() {
              losses++;
            }
          };
        }
      };
    }

    getContext(type) {
      return type === "webgl" ? this.gl : null;
    }

    transferToImageBitmap() {
      return ++frame;
    }
  }

  const environment = {
    OffscreenCanvas: Sheet,
    devicePixelRatio: 2,
    window: {
      setTimeout: fn => {
        return fn();
      }
    }
  };

  for (const [
    key,
    value
  ] of Object.entries(environment)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);

    t.after(() => {
      if (original) {
        Object.defineProperty(globalThis, key, original);
      } else {
        delete globalThis[key];
      }
    });
    globalThis[key] = value;
  }

  const output = new Map();

  const views = kinds.map(kind => {
    return surface({
      getContext(type) {
        assert.equal(type, "bitmaprenderer");

        return {
          transferFromImageBitmap(image) {
            output.set(kind, image);
          }
        };
      }
    }, true);
  });

  assert.equal(created, 1);

  for (const view of views) {
    assert.equal(view.gl, views[0].gl);
    view.present();
  }

  assert.equal(new Set(output.values()).size, kinds.length);
  const last = views.pop();

  for (const view of views) {
    view.release();
  }

  assert.equal(losses, 0);
  last.clear();
  assert.deepEqual(new Set(output.values()), new Set([
    null
  ]));
  last.present();
  assert.equal(output.get(kinds.at(-1)), kinds.length + 1);
  last.release();
  assert.equal(losses, 1);

  // 老设备没有位图合成表面时，仍可用本地 WebGL 1。
  const standalone = new Sheet(160, 160);

  const single = surface(standalone, true);

  assert.equal(single.gl.canvas, standalone);
  single.release();
  assert.equal(losses, 2);
});
