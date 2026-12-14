import assert from "node:assert/strict";
import test from "node:test";

import {
  paintCommitted
} from "@/modules/screenshot/utils/drawing";

const bounds = {
  x: 0,
  y: 0,
  width: 3840,
  height: 2160
};

test("原图只绘制一次，追加标注不重放历史，撤销恢复原图，重做只重绘新增项", () => {
  const calls = [];

  const context = {
    canvas: bounds,
    clearRect() {
      calls.push("clear");
    },
    drawImage() {
      calls.push("base");
    },
    beginPath() {

      // 这里只检查底图与标注的绘制次数。
    },
    strokeRect() {
      calls.push(context.strokeStyle);
    }
  };

  const image = {};

  const a = {
    tool: "rectangle",
    points: [
      {
        x: 0,
        y: 0
      },
      {
        x: 100,
        y: 80
      }
    ],
    lineWidth: 3,
    color: "red"
  };

  const b = {
    ...a,
    color: "green"
  };

  let scene;

  for (const marks of [
    [],
    [],
    [
      a
    ],
    [
      a,
      b
    ],
    [
      a,
      b
    ],
    [
      a
    ],
    [
      a,
      b
    ],
    [
      b
    ]
  ]) {
    scene = paintCommitted(context, image, marks, scene);
  }

  assert.deepEqual(calls, [
    "clear",
    "base",
    "red",
    "green",
    "clear",
    "base",
    "red",
    "green",
    "clear",
    "base",
    "green"
  ]);
});
