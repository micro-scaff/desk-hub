import assert from "node:assert/strict";
import test from "node:test";

import managePins from "@/modules/screenshot/main/pin/managePins";
import updatePins from "@/modules/screenshot/main/pin/updatePins";

function item(x, y, selected, hidden = false) {
  const win = {
    visible: !hidden,
    x,
    y,
    webContents: {
      send(value) {
        win.lastEvent = value;
      }
    },
    getBounds() {
      return {
        x: win.x,
        y: win.y,
        width: 160,
        height: 120
      };
    },
    setPosition(left, top) {
      win.x = left;
      win.y = top;
    },
    setOpacity(value) {
      win.opacity = value;
    },
    isDestroyed() {
      return false;
    },
    isVisible() {
      return win.visible;
    },
    showInactive() {
      win.visible = true;
    },
    hide() {
      win.visible = false;
    },
    close() {
      win.closed = true;
    }
  };

  return {
    win,
    history: [],
    group: "",
    opacity: 1,
    selected,
    hidden
  };
}

function fixture() {
  const left = item(-600, -40, true);

  const right = item(300, 480, true);

  const other = item(160, 120, false);

  const hidden = item(720, 400, false, true);

  const set = {
    main: () => {
      return {};
    },
    groups: [],
    solo: false,
    pins: new Map([
      left,
      right,
      other,
      hidden
    ].map((pin, index) => {
      return [
        index,
        pin
      ];
    }))
  };

  const manage = action => {
    managePins(set, action);
    updatePins(set);
  };

  return {
    set,
    left,
    right,
    other,
    hidden,
    manage
  };
}

test("多选跨屏移动、调透明度和关闭仅作用于选中窗口", () => {
  const {
    left, right, other, manage
  } = fixture();

  manage({
    kind: "move",
    x: 72,
    y: -100
  });
  assert.equal(left.win.x, -528);
  assert.equal(right.win.x - left.win.x, 900);
  assert.equal(right.win.y - left.win.y, 520);
  assert.equal(other.win.x, 160);
  manage({
    kind: "opacity",
    value: 0.4
  });
  assert.equal(left.win.opacity, 0.4);
  assert.equal(right.win.opacity, 0.4);
  assert.equal(other.opacity, 1);
  manage({
    kind: "close"
  });
  assert.ok(left.win.closed && right.win.closed);
  assert.ok(!other.win.closed);
});

test("组的排序、改名、整体移动、隐藏和解散不删除贴图", () => {
  const {
    set, left, right, other, manage
  } = fixture();

  manage({
    kind: "create",
    group: "参考"
  });
  manage({
    kind: "none"
  });
  manage({
    kind: "create",
    group: "校对"
  });
  manage({
    kind: "sort",
    group: "校对",
    step: -1
  });
  manage({
    kind: "rename",
    group: "参考",
    name: "原稿"
  });
  assert.deepEqual(set.groups, [
    "校对",
    "原稿"
  ]);
  assert.equal(left.group, "原稿");
  assert.equal(right.group, "原稿");
  assert.equal(other.group, "");
  assert.throws(() => {
    manage({
      kind: "rename",
      group: "原稿",
      name: "校对"
    });
  }, /不重复/);
  manage({
    kind: "move",
    group: "原稿",
    x: 44,
    y: 0
  });
  assert.equal(left.win.x, -556);
  assert.equal(right.win.x, 344);
  manage({
    kind: "visible",
    group: "原稿",
    visible: false
  });
  assert.equal(left.win.visible, false);
  assert.equal(right.win.visible, false);
  assert.equal(other.win.visible, true);
  manage({
    kind: "dissolve",
    group: "原稿"
  });
  assert.equal(set.pins.size, 4);
  assert.equal(left.group, "");
  manage({
    kind: "showAll"
  });
  assert.equal(left.win.visible, true);
});

test("Solo 恢复原显隐，期间新开和关闭的窗口不被错误恢复", () => {
  const {
    set, left, right, hidden, other, manage
  } = fixture();

  manage({
    kind: "solo"
  });
  assert.equal(left.win.visible, true);
  assert.equal(right.win.visible, true);
  assert.equal(other.win.visible, false);
  assert.equal(hidden.win.visible, false);
  set.pins.delete(1);
  const fresh = item(0, 0, true);

  set.pins.set(99, fresh);
  manage({
    kind: "solo"
  });
  assert.equal(set.pins.has(1), false);
  assert.equal(fresh.win.visible, true);
  assert.equal(other.win.visible, true);
  assert.equal(hidden.win.visible, false);
  manage({
    kind: "solo"
  });
  manage({
    kind: "none"
  });
  assert.equal(set.solo, false);
  assert.equal(other.win.visible, true);
  assert.equal(hidden.win.visible, false);
});
