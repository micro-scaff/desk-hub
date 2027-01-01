/**
 * 验证标注工具的几何约束、选择变换和操作历史。
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  annotationHistory
} from "@/shared/capture/utils/drawing";
import constrainPoint from "@/shared/capture/utils/drag/constrainPoint";
import enclosed from "@/shared/capture/utils/drawing/enclosed";
import hitMark from "@/shared/capture/utils/drawing/hitMark";
import markBounds from "@/shared/capture/utils/drawing/markBounds";
import transformMark from "@/shared/capture/utils/drawing/transformMark";
import translateMark from "@/shared/capture/utils/drawing/translateMark";

function point(x, y) {
  return {
    x,
    y
  };
}

const area = {
  x: 10,
  y: 10,
  width: 120,
  height: 80
};

const shape = {
  id: "box",
  tool: "round",
  points: [
    point(25, 20),
    point(85, 40)
  ],
  color: "#000000",
  lineWidth: 3
};

test("普通标注自由拖动，仅圆形区域在遇到边缘时按同一边长收缩", () => {
  const end = point(30, 13);

  assert.deepEqual(constrainPoint(shape, end, area), end);
  assert.deepEqual(constrainPoint(shape, point(128, 13), area), point(128, 13));
  const blur = {
    ...shape,
    tool: "blur",
    region: "circle"
  };

  assert.deepEqual(constrainPoint(blur, point(18, 82), area), point(10, 35));
  assert.deepEqual(constrainPoint(blur, point(128, 13), area), point(35, 10));
});

test("旋转后按对象局部坐标命中，缩放保持中心，套索根据对象中心取舍", () => {
  const rotated = transformMark(shape, point(55, 20), point(65, 30), "rotate");

  assert.equal(rotated.angle, 90);
  assert.ok(hitMark(rotated, point(55, 5)));
  assert.ok(!hitMark(rotated, point(25, 30)));
  const larger = transformMark(rotated, point(65, 60), point(75, 90), "scale");

  assert.deepEqual(markBounds(larger), {
    x: -5,
    y: 10,
    width: 120,
    height: 40
  });
  assert.ok(enclosed(shape, [
    point(10, 10),
    point(110, 10),
    point(55, 60)
  ]));
  assert.ok(!enclosed(shape, [
    point(10, 10),
    point(30, 10),
    point(55, 60)
  ]));
  assert.equal(shape.angle, undefined);
});

test("折线节点独立编辑，撤销和重做保留其他图层，撤销后删除会清除重做分支", () => {
  const line = {
    ...shape,
    id: "line",
    tool: "polyline",
    points: [
      point(30, 0),
      point(75, 20),
      point(75, 40)
    ]
  };

  const moved = transformMark(line, line.points[1], point(35, 10), "1");

  assert.deepEqual(moved.points, [
    line.points[0],
    point(35, 10),
    line.points[2]
  ]);
  assert.ok(hitMark(moved, point(55, 25), 1));
  assert.ok(!hitMark(moved, point(48, 1), 1));
  const before = {
    marks: [
      line,
      shape
    ],
    redo: []
  };

  const after = annotationHistory(before, [
    moved,
    shape
  ]);

  const restored = annotationHistory(after, "undo");

  assert.equal(restored.marks, before.marks);
  assert.equal(annotationHistory(restored, "redo").marks, after.marks);
  assert.equal(after.marks[1], before.marks[1]);
  const deleted = annotationHistory(restored, [
    shape
  ]);

  assert.equal(annotationHistory(deleted, "redo"), deleted);
});

test("放大镜取样点与镜片可独立调整，可编辑副本以选区为原点平移两者", () => {
  const lens = {
    ...shape,
    tool: "lens"
  };

  const next = transformMark(lens, point(55, 30), point(15, 15), "sample");

  assert.deepEqual(next.points, lens.points);
  const copy = translateMark(next, -10, -10);

  assert.deepEqual(copy.sample, point(5, 5));
  assert.deepEqual(copy.points, [
    point(15, 10),
    point(75, 30)
  ]);
});
