/**
 * 用模拟的画板提交时机验证窗口识别前的单击、双击与取消。复制回调只记录次数。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const host = `data:text/javascript,${encodeURIComponent(`
  export const state = {};
  export const createContext = value => value;
  export const use = () => state.hints;
  export const useRef = () => state.ref;
  export const useLayoutEffect = effect => state.effects.push(effect);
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
  default: windowClick
} = await import("@/shared/capture/hooks/useWindowClick");

const {
  state
} = await import(host);

loader.deregister();

const point = {
  x: 100,
  y: 80
};

const bounds = {
  x: 0,
  y: 0,
  width: 800,
  height: 600
};

const target = {
  ...point,
  width: 300,
  height: 200
};

/**
 * 在窗口列表返回和选区实际提交之间留出可控的间隔。
 * @param t 当前用例。
 * @returns 触发点击、交付窗口、提交选区和检查输出的方法。
 */
function setup(t) {
  const pending = Promise.withResolvers();

  state.ref = {};
  state.hints = {
    pendingHints: pending.promise
  };
  const select = t.mock.fn();

  const copy = t.mock.fn();

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: new EventTarget()
  });

  /**
   * 使用同一个画板引用提交当前选区，重复提交模拟后续重绘。
   * @param selection 当前已确认的选区。
   * @returns 本轮交互回调。
   */
  function render(selection) {
    state.effects = [];
    const result = windowClick({
      selection,
      copy,
      select
    });

    for (const effect of state.effects) {
      const cleanup = effect();

      if (cleanup) {
        state.unmount = cleanup;
      }
    }

    return result;
  }

  const actions = render();

  t.after(() => {
    state.unmount();
    delete globalThis.window;
  });

  return {
    ...actions,
    render,
    copy,
    select,
    finish: () => {
      pending.resolve({
        windows: [
          target
        ]
      });
      state.hints = {};

      return pending.promise;
    }
  };
}

test("选窗结果晚于双击时，等对应选区提交后只复制一次", async t => {
  const fixture = setup(t);

  fixture.pickWindow(point, bounds);
  window.dispatchEvent(new Event("pointerdown"));
  fixture.pickWindow(point, bounds);
  fixture.doubleClick();
  await fixture.finish();
  assert.equal(fixture.copy.mock.callCount(), 0);
  assert.equal(fixture.select.mock.callCount(), 1);
  assert.equal(fixture.select.mock.calls[0].arguments[0], target);
  fixture.render(target);
  fixture.render(target);
  assert.equal(fixture.copy.mock.callCount(), 1);
});

test("单击等待窗口不复制，已有选区的双击直接复制", async t => {
  const fixture = setup(t);

  fixture.pickWindow(point, bounds);
  await fixture.finish();
  const ready = fixture.render(target);

  assert.equal(fixture.copy.mock.callCount(), 0);
  ready.doubleClick(target);
  assert.equal(fixture.copy.mock.callCount(), 1);
});

test("双击等待期间失焦或卸载不选窗，也不复制下一次拖选", async t => {
  const fixture = setup(t);

  fixture.pickWindow(point, bounds);
  fixture.doubleClick();
  window.dispatchEvent(new Event("blur"));
  fixture.render(bounds);
  fixture.pickWindow(point, bounds);
  fixture.doubleClick();
  state.unmount();
  await fixture.finish();
  assert.equal(fixture.select.mock.callCount(), 0);
  assert.equal(fixture.copy.mock.callCount(), 0);
});

test("双击对应的窗口与最后提交的选区不一致时不复制", async t => {
  const fixture = setup(t);

  fixture.pickWindow(point, bounds);
  fixture.doubleClick();
  await fixture.finish();
  fixture.render(bounds);
  assert.equal(fixture.copy.mock.callCount(), 0);
});
