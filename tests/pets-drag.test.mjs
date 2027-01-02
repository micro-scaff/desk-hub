/**
 * 验证桌面只接收宠物、按钮和本次拖动的输入。
 */
import assert from "node:assert/strict";
import test from "node:test";

import attachPetDrag from "@/modules/pets/desktop/input/attachPetDrag";
import onCursorHit from "@/modules/pets/desktop/input/onCursorHit";
import watchDesktopInput from "@/modules/pets/desktop/input/watchDesktopInput";
import bridge from "@/modules/pets/ipc/bridge";

function fixture(t) {
  let captured;

  let cursor;

  const changes = [];

  const controller = {
    drag: t.mock.fn(),
    drop: t.mock.fn(),
    hover: t.mock.fn()
  };

  const element = Object.assign(new EventTarget(), {
    dataset: {},
    offsetWidth: 100,
    offsetHeight: 100,
    getBoundingClientRect: () => {
      return {
        left: 50,
        top: 70
      };
    },
    setPointerCapture: id => {
      captured = id;
    },
    hasPointerCapture: id => {
      return captured === id;
    },
    releasePointerCapture: id => {
      assert.equal(id, captured);
      captured = undefined;
    }
  });

  const pets = {
    hit: next => {
      changes.push(next);
    },
    onCursor: listener => {
      cursor = listener;

      return () => {
        cursor = undefined;
      };
    }
  };

  bridge.connect(pets);
  const overlay = Object.assign(new EventTarget(), {
    innerWidth: 900,
    innerHeight: 700
  });

  const page = Object.assign(new EventTarget(), {
    hidden: false,
    querySelector: () => {
      return element.dataset.petGrab && element;
    },
    elementFromPoint: x => {
      return {
        closest: selector => {
          return (x === 75 && selector.includes("[data-pet-body]")) || (x === 400 && selector.includes("button:enabled"));
        }
      };
    }
  });

  Object.defineProperties(globalThis, {
    document: {
      configurable: true,
      value: page
    },
    window: {
      configurable: true,
      value: overlay
    }
  });
  const off = watchDesktopInput();

  const detach = attachPetDrag(element, controller);

  t.after(() => {
    detach();
    off();
    bridge.connect(undefined);
    delete globalThis.window;
    delete globalThis.document;
  });

  function send(type, x = 75, y = 100, id = 1, button = 0) {
    const event = Object.assign(new Event(type, {
      cancelable: true
    }), {
      isPrimary: true,
      button,
      buttons: type === "pointerup" ? 0 : 1,
      pointerId: id,
      clientX: x,
      clientY: y
    });

    element.dispatchEvent(event);
    window.dispatchEvent(event);

    return event.defaultPrevented;
  }

  return {
    send,
    cursor,
    controller,
    changes,
    element,
    detach
  };
}

test("多位监听者共享一次命中查询，指针不动时仍会重新检查移动中的宠物", t => {
  const {
    cursor, changes
  } = fixture(t);

  const target = t.mock.method(document, "elementFromPoint");

  const hover = t.mock.fn();

  const off = onCursorHit(hover);

  try {
    cursor(75, 100);
    assert.equal(target.mock.callCount(), 1);
    assert.deepEqual(changes, [
      true
    ]);
    target.mock.mockImplementation(() => {
      return null;
    });
    cursor(75, 100);
    assert.equal(target.mock.callCount(), 2);
    assert.equal(hover.mock.callCount(), 2);
    assert.deepEqual(changes, [
      true,
      false
    ]);
  } finally {
    off();
  }

  cursor(75, 100);
  assert.equal(hover.mock.callCount(), 2);
});

test("拖动保留抓取点，跨出本体继续接收输入，松手后空白处穿透，按钮仍可点击", t => {
  const {
    send, cursor, controller, changes, element
  } = fixture(t);

  cursor(0, 0);
  cursor(75, 100);
  assert.equal(send("pointerdown"), true);
  assert.ok(element.hasPointerCapture(1));
  send("pointermove", 76, 101);
  assert.equal(controller.drag.mock.callCount(), 0);
  send("pointermove", 425, 180);
  assert.deepEqual(controller.drag.mock.calls[0].arguments[0], {
    x: 0.5,
    y: 0.25
  });
  cursor(800, 200);
  assert.deepEqual(changes, [
    true
  ]);
  send("pointerup", 955, -5);
  assert.deepEqual(controller.drag.mock.calls.at(-1).arguments[0], {
    x: 1,
    y: 0
  });
  assert.equal(controller.drop.mock.callCount(), 1);
  assert.equal(element.hasPointerCapture(1), false);
  cursor(400, 20);
  cursor(0, 20);
  assert.deepEqual(changes, [
    true,
    false,
    true,
    false
  ]);
});

test("只接受主键和同一指针，取消、失去捕获与窗口隐藏不会遗留拖动", t => {
  const {
    send, controller, element, detach
  } = fixture(t);

  send("pointerdown", 75, 100, 1, 2);
  assert.equal(element.dataset.petGrab, undefined);
  send("pointerdown");
  send("pointermove", 425, 180, 2);
  send("pointerup", 425, 180, 2);
  assert.equal(controller.drag.mock.callCount(), 0);
  assert.equal(controller.drop.mock.callCount(), 0);
  send("pointercancel");
  send("lostpointercapture");
  assert.equal(controller.drop.mock.callCount(), 1);
  send("pointerdown");
  send("lostpointercapture");
  assert.equal(controller.drop.mock.callCount(), 2);
  send("pointerdown");
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(controller.drop.mock.callCount(), 3);
  send("pointerdown");
  detach();
  send("pointerdown");
  assert.equal(element.dataset.petGrab, undefined);
  assert.equal(controller.drop.mock.callCount(), 4);
});

test("从外部拖选经过宠物不接管输入，松手后重新命中宠物", t => {
  const {
    cursor, changes
  } = fixture(t);

  function move(buttons) {
    window.dispatchEvent(Object.assign(new Event("mousemove"), {
      clientX: 75,
      clientY: 100,
      buttons
    }));
  }

  move(1);
  cursor(75, 100);
  assert.deepEqual(changes, []);
  move(0);
  assert.deepEqual(changes, [
    true
  ]);
  document.hidden = true;
  document.dispatchEvent(new Event("visibilitychange"));
  cursor(75, 100);
  assert.deepEqual(changes, [
    true,
    false
  ]);
});
