/** 验证宠物帧调度、共享绘制及暂停和恢复。 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";
import schedule from "@/modules/pets/renderer/pixi/runtime/schedule";

// 只模拟画布挂载，实际的绘制循环、步态和过渡都由源码执行。
const host = `data:text/javascript,${encodeURIComponent(`
  export const effects = [];
  export const useLayoutEffect = effect => effects.push(effect);
  export const useRef = value => ({current: value});
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    return id === "react" ? {
      shortCircuit: true,
      url: host
    } : next(id, context);
  }
});

const {
  default: mountCanvas
} = await import("@/modules/pets/renderer/canvas2d/useAvatarCanvas");

const {
  effects
} = await import(host);

loader.deregister();

function fixture(t, engine, cost = 0) {
  const canvas = Object.assign(new EventTarget(), {
    clientWidth: 69
  });

  const pending = new Set();

  let now = 0;

  let clock = 0;

  t.mock.getter(navigator, "hardwareConcurrency", () => {
    return 8;
  });
  t.mock.method(performance, "now", () => {
    return clock;
  });

  const env = {
    document: new EventTarget(),
    devicePixelRatio: 1,
    window: {
      devicePixelRatio: 1
    },
    ResizeObserver: class {
      observe = t.mock.fn();

      disconnect = t.mock.fn();
    },
    requestAnimationFrame(callback) {
      pending.add(callback);

      return callback;
    },
    cancelAnimationFrame(callback) {
      pending.delete(callback);
    }
  };

  Object.assign(globalThis, env);
  const input = {
    kind: "dog",
    scene: "desktop",
    stage: 0,
    pose: "run",
    gait: {
      period: 400,
      phase: () => {
        return now * 2 * Math.PI / 400;
      }
    }
  };

  const driver = actor();

  const frames = [];

  function paint(props, delta) {
    clock += cost;
    frames.push(driver.advance({
      ...props
    }, delta));

    return true;
  }

  let dispose;

  if (engine === "Pixi") {
    ({
      dispose
    } = schedule(canvas, () => {
      return input;
    }, paint));
  } else {
    const ref = mountCanvas(input, () => {
      return {
        paint
      };
    });

    ref.current = canvas;

    for (const effect of effects) {
      dispose = effect() ?? dispose;
    }

    effects.length = 0;
  }

  t.after(() => {
    dispose();

    for (const key of Object.keys(env)) {
      delete globalThis[key];
    }
  });

  return {
    frames,
    pending,
    update(props) {
      Object.assign(input, props);
      document.dispatchEvent(new Event("visibilitychange"));
    },
    tick(ms) {
      now = ms;

      const callbacks = [
        ...pending
      ];

      pending.clear();

      for (const callback of callbacks) {
        callback(100 + ms);
      }

      return frames.at(-1);
    }
  };
}

test("同窗两只宠物共享刷新请求，隐藏时停绘并在恢复后独立释放", t => {
  const {
    tick, frames, pending, update
  } = fixture(t, "Pixi");

  const draw = t.mock.fn(() => {
    return true;
  });

  const second = schedule({
    clientWidth: 69
  }, () => {
    return {
      pose: "run"
    };
  }, draw);

  try {
    assert.equal(pending.size, 1);
    tick(0);
    assert.equal(draw.mock.callCount(), 1);
    assert.equal(frames.length, 1);
    assert.equal(pending.size, 1);
    document.hidden = true;
    update({});
    assert.equal(pending.size, 0);
    document.hidden = false;
    update({});
    assert.equal(pending.size, 1);
    second.dispose();
    tick(100);
    assert.equal(draw.mock.callCount(), 1);
    assert.equal(frames.length, 2);
  } finally {
    second.dispose();
  }
});

for (const engine of [
  "Pixi",
  "Canvas"
]) {
  test(`${engine} 跑动时逐刷新帧抵消桌面位移，收脚完成后再降低待机帧率`, t => {
    const {
      tick, frames, update
    } = fixture(t, engine);

    const anchor = tick(0).ParamStepFR;

    // 支撑脚要在合成器的每一帧落在同一位置，包括高刷新率屏幕上的中间帧。
    for (let i = 1; i <= 6; i++) {
      const ms = 1000 * i / 120;

      const foot = tick(ms);

      assert.equal(foot.ParamLiftFR, 0);
      assert.ok(Math.abs(foot.ParamStepFR + 256 * .6 * ms / 400 - anchor) < 1e-6);
    }

    update({
      pose: "idle",
      gait: undefined
    });
    const count = frames.length;

    for (let i = 0; i <= 13; i++) {
      tick(60 + 1000 * i / 60);
      assert.equal(frames.length, count + i + 1);
    }

    for (let i = 14; i <= 48; i++) {
      tick(60 + 1000 * i / 60);
    }

    assert.equal(frames.at(-1).ParamRun, 0);
    assert.ok(frames.length < count + 40);
  });

  test(`${engine} 持续高开销时仍能降载，暂停时只重绘一次`, t => {
    const {
      tick, frames, update, pending
    } = fixture(t, engine, 30);

    for (let i = 0; i < 24; i++) {
      tick(1000 * i / 60);
    }

    assert.ok(frames.length > 4 && frames.length <= 11);
    const count = frames.length;

    update({
      paused: true
    });
    tick(410);
    assert.equal(frames.length, count + 1);
    assert.equal(pending.size, 0);
  });
}
