import assert from "node:assert/strict";
import test from "node:test";

import watchPointerEnd from "@/shared/capture/utils/drag/watchPointerEnd";

function dispatch(target, type, fields = {}) {
  const event = Object.assign(new Event(type), fields);

  target.dispatchEvent(event);

  return event;
}

test("截图手势在窗口外松手、指针丢失、无按键移动、重新点击和失焦时清理监听", t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis, "window");

  Object.defineProperty(globalThis, "window", {
    value: new EventTarget(),
    configurable: true
  });
  t.after(() => {
    if (previous) {
      Object.defineProperty(globalThis, "window", previous);
    } else {
      delete globalThis.window;
    }
  });

  for (const type of [
    "pointerup",
    "pointercancel",
    "pointermove",
    "pointerdown",
    "lostpointercapture",
    "blur"
  ]) {
    let captured = true;

    const board = Object.assign(new EventTarget(), {
      hasPointerCapture: () => {
        return captured;
      },
      releasePointerCapture: () => {
        captured = false;
      }
    });

    const results = [];

    const unwatch = watchPointerEnd(board, 7, event => {
      results.push(event);
      unwatch();
    }, "mouse");

    dispatch(window, "pointerup", {
      pointerId: 8
    });
    dispatch(window, "pointerdown", {
      pointerId: 8,
      button: 0,
      pointerType: "touch"
    });
    dispatch(window, "pointermove", {
      pointerId: 7,
      pointerType: "mouse",
      buttons: 1
    });
    assert.equal(results.length, 0);

    const target = type === "lostpointercapture" ? board : window;

    const event = dispatch(target, type, {
      pointerId: type === "pointerdown" ? 9 : 7,
      pointerType: "mouse",
      buttons: 0,
      button: 0
    });

    assert.deepEqual(results, [
      type === "pointerup" || type === "pointermove" ? event : undefined
    ]);
    assert.equal(captured, false);
    dispatch(window, "pointerup", {
      pointerId: 7
    });
    dispatch(window, "blur");
    assert.equal(results.length, 1);
  }
});
