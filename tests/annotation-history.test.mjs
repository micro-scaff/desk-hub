import assert from "node:assert/strict";
import test from "node:test";

import {
  annotationHistory
} from "@/modules/screenshot/utils/drawing";

const box = {
  tool: "rectangle",
  points: [
    {
      x: 4,
      y: 8
    },
    {
      x: 64,
      y: 36
    }
  ],
  color: "red",
  lineWidth: 3
};

const mosaic = {
  ...box,
  tool: "mosaic"
};

const watermark = {
  tool: "watermark",
  bounds: {
    x: 0,
    y: 0,
    width: 160,
    height: 90
  },
  watermark: {
    content: "仅供核对",
    color: "white",
    position: {
      x: 0.45,
      y: 0.5
    },
    size: 0.3,
    opacity: 0.6,
    angle: 15,
    tiled: true
  }
};

// 每次操作前保留快照，防止清空或重做时改写旧画面的标注与水印参数。
function history() {
  let state = {
    marks: [],
    cleared: [],
    redo: []
  };

  return (...actions) => {
    for (const action of actions) {
      const snapshot = structuredClone(state);

      const next = annotationHistory(state, action);

      assert.deepEqual(state, snapshot);
      state = next;
    }

    return state.marks;
  };
}

test("清空移除全部标注，一次撤销按原顺序恢复，重做再次清空", () => {
  const apply = history();

  assert.deepEqual(apply(box, watermark, mosaic, "clear"), []);
  assert.deepEqual(apply("undo"), [
    box,
    watermark,
    mosaic
  ]);
  assert.deepEqual(apply("redo"), []);
  assert.deepEqual(apply("undo", "undo"), [
    box,
    watermark
  ]);
  assert.deepEqual(apply("redo", "redo"), []);
});

test("清空后继续绘制并再次清空，两组标注分别撤销和重做", () => {
  const apply = history();

  assert.deepEqual(apply(box, "clear", mosaic, "clear"), []);
  assert.deepEqual(apply("undo"), [
    mosaic
  ]);
  assert.deepEqual(apply("undo"), []);
  assert.deepEqual(apply("undo"), [
    box
  ]);
  assert.deepEqual(apply("redo", "redo"), [
    mosaic
  ]);
  assert.deepEqual(apply("redo"), []);
});

test("空画布上重复清空不增加历史，也不破坏已有的重做操作", () => {
  const apply = history();

  assert.deepEqual(apply(box, "clear", "clear", "undo"), [
    box
  ]);
  assert.deepEqual(apply("undo", "clear", "redo"), [
    box
  ]);
  assert.deepEqual(apply("redo"), []);
});

test("撤销后清空或新增标注，均不应再重做旧分支", () => {
  const apply = history();

  assert.deepEqual(apply(box, mosaic, "undo", "clear", "redo"), []);
  assert.deepEqual(apply("undo", watermark, "redo"), [
    box,
    watermark
  ]);
});
