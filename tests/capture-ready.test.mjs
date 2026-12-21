import assert from "node:assert/strict";
import test from "node:test";

import notifyOverlayReady from "@/modules/screenshot/components/Board/notifyOverlayReady";

function fixture(t, mac = true) {
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  const ready = t.mock.fn();

  const frames = new Set();

  Object.assign(globalThis, {
    window: {
      setTimeout,
      deskHub: {
        mac,
        capture: {
          ready
        }
      }
    },
    requestAnimationFrame(callback) {
      frames.add(callback);

      return callback;
    },
    cancelAnimationFrame(callback) {
      frames.delete(callback);
    }
  });
  t.after(() => {
    delete globalThis.window;
    delete globalThis.requestAnimationFrame;
    delete globalThis.cancelAnimationFrame;
  });

  return {
    ready,
    frames,
    paint: () => {
      for (const callback of frames) {
        frames.delete(callback);
        callback();
      }
    }
  };
}

test("macOS 在首帧绘制后的任务里通知就绪，超时回调不会重复通知", t => {
  const {
    ready, paint
  } = fixture(t);

  notifyOverlayReady();
  paint();
  assert.equal(ready.mock.callCount(), 0);
  t.mock.timers.tick(0);
  assert.equal(ready.mock.callCount(), 1);
  t.mock.timers.tick(40);
  assert.equal(ready.mock.callCount(), 1);
});

test("macOS 窗口停帧时仍会唤起，卸载时清理尚未触发的帧和定时器", t => {
  const {
    ready, frames, paint
  } = fixture(t);

  notifyOverlayReady();
  t.mock.timers.tick(34);
  assert.equal(ready.mock.callCount(), 1);
  assert.equal(frames.size, 0);
  const cancel = notifyOverlayReady();

  cancel();
  assert.equal(frames.size, 0);
  const unmount = notifyOverlayReady();

  paint();
  unmount();
  t.mock.timers.tick(40);
  assert.equal(ready.mock.callCount(), 1);
});

test("非 macOS 浮层立即通知就绪，不依赖隐藏窗口中的动画帧", t => {
  const {
    ready, frames
  } = fixture(t, false);

  notifyOverlayReady();
  assert.equal(frames.size, 0);
  assert.equal(ready.mock.callCount(), 1);
});
