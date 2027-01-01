/**
 * 验证浮层选窗、框选与可配置的精确取点行为。
 */
import assert from "node:assert/strict";
import test from "node:test";

import selectionDefaults from "@/settings/schema/selectionDefaults";
import resolveCursorDirection from "@/shared/capture/components/Selection/resolveCursorDirection";
import moveCursor from "@/shared/capture/components/Selection/moveCursor";
import {
  beginDrag,
  selectionAt,
  trackDrag
} from "@/shared/capture/utils/drag";
import windowAt from "@/shared/capture/utils/drag/windowAt";
import {
  toPoint
} from "@/shared/capture/utils/geometry";

function box(x, y, width, height) {
  return {
    x,
    y,
    width,
    height
  };
}

const image = box(0, 0, 1920, 1080);

const viewport = {
  left: 0,
  top: 0,
  width: 1280,
  height: 720
};

const front = box(150, 90, 600, 480);

const back = box(60, 30, 1200, 720);

const windows = [
  front,
  back
];

function pointer(clientX = 200, clientY = 100) {
  return {
    clientX,
    clientY
  };
}

const start = toPoint(pointer(), viewport, image);

function begin(options = {}) {
  return beginDrag({
    point: start,
    tool: "select",
    windows,
    ...options
  });
}

test("重叠窗口按前后顺序命中，边缘不重复命中，鼠标离屏或枚举失败无高亮", () => {
  const right = toPoint(pointer(500, 100), viewport, image);

  const bottom = toPoint(pointer(200, 380), viewport, image);

  assert.equal(windowAt(windows, start), front);
  assert.equal(windowAt(windows, front), front);
  assert.equal(windowAt(windows, right), back);
  assert.equal(windowAt(windows, bottom), back);
  assert.equal(windowAt(windows, image), undefined);
  assert.equal(windowAt(windows, undefined), undefined);
  assert.equal(windowAt(undefined, start), undefined);
});

test("悬停不形成选区，单击确认命中窗口，未命中或禁用识别时仍可单击全屏", () => {
  const action = begin();

  assert.equal(selectionAt(action, start, image, false), undefined);
  assert.equal(selectionAt(action, start, image, true), front);
  assert.equal(selectionAt(begin({
    point: image
  }), image, image, true), image);
  assert.equal(selectionAt(begin({
    windows: undefined
  }), start, image, true), image);
});

test("从窗口内拖动仍按原图像素框选，单轴拖动、拖回原点和失焦不会意外选窗", () => {
  const selected = [];

  function gesture() {
    return trackDrag({
      action: begin(),
      bounds: image,
      rect: viewport,
      recoverSelection: true,
      select: value => {
        selected.push(value);
      }
    }, {
      requestAnimationFrame: () => {
        return 1;
      },
      cancelAnimationFrame: () => {

        // 测试在首帧绘制前松手。
      }
    });
  }

  gesture().interrupt();
  assert.equal(selected.length, 0);
  gesture().update(pointer(300, 100), true);
  const drag = gesture();

  drag.update(pointer(300, 200));
  drag.update(pointer(), true);
  gesture().update(pointer(300, 200), true);
  gesture().update(pointer(), true);
  assert.deepEqual(selected, [
    undefined,
    undefined,
    box(300, 150, 150, 150),
    front
  ]);
});

test("正式选区仍优先移动和缩放，点击外部不会被其他候选窗口替换", () => {
  assert.equal(begin({
    selection: front
  }).type, "move");
  assert.equal(begin({
    selection: front,
    direction: "nw"
  }).type, "resize");
  const action = begin({
    selection: front,
    point: back
  });

  assert.equal(selectionAt(action, back, image, true), front);
});

test("精确取点每次移动一个原图像素，无鼠标时从中心开始，边缘不会越界", () => {
  assert.deepEqual(moveCursor(start, "left", 1920, 1080), {
    x: 299,
    y: 150
  });
  assert.deepEqual(moveCursor(undefined, "down", 1920, 1080), {
    x: 960,
    y: 541
  });
  assert.deepEqual(moveCursor(start, "up", 1920, 1080), {
    x: 300,
    y: 149
  });
  assert.deepEqual(moveCursor(start, "right", 300, 150), start);
});

test("自定义方向键支持长按且只匹配完整按键，替换后的方向键和旧加速键失效", t => {
  const element = Object.getOwnPropertyDescriptor(globalThis, "HTMLElement");

  Object.defineProperty(globalThis, "HTMLElement", {
    configurable: true,
    value: class {}
  });
  t.after(() => {
    if (element) {
      Object.defineProperty(globalThis, "HTMLElement", element);
    } else {
      delete globalThis.HTMLElement;
    }
  });
  const keys = {
    ...selectionDefaults,
    left: "Alt+Shift+J"
  };

  const press = {
    code: "KeyJ",
    shiftKey: true,
    altKey: true,
    repeat: true
  };

  assert.equal(resolveCursorDirection(press, keys, true), "left");
  assert.equal(resolveCursorDirection({
    ...press,
    ctrlKey: true
  }, keys, true), undefined);
  assert.equal(resolveCursorDirection({
    code: "ArrowDown"
  }, keys, false), "down");
  assert.equal(resolveCursorDirection({
    code: "ArrowDown",
    shiftKey: true
  }, keys, false), undefined);

  for (const code of [
    "ArrowLeft",
    "Enter",
    "Space"
  ]) {
    assert.equal(resolveCursorDirection({
      code
    }, keys, false), undefined);
  }
});
