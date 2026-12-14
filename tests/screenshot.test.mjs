import assert from "node:assert/strict";
import test from "node:test";

import {
  beginDrag,
  extendMark,
  selectionAt
} from "@/modules/screenshot/utils/drag";
import {
  paint,
  validateSource
} from "@/modules/screenshot/utils/drawing";
import {
  toPoint
} from "@/modules/screenshot/utils/geometry";

const bounds = {
  x: 0,
  y: 0,
  width: 1920,
  height: 1080
};

const origin = {
  x: 120,
  y: 150
};

test("单击可全选，单向拖动和拖回原点不能误选整屏", () => {
  const select = {
    type: "select",
    start: origin
  };

  assert.deepEqual(selectionAt(select, origin, bounds, true), bounds);
  assert.equal(selectionAt(select, {
    x: 400,
    y: 150
  }, bounds, true), undefined);
  assert.equal(selectionAt(select, {
    x: 120,
    y: 800
  }, bounds, true), undefined);
  assert.equal(selectionAt({
    ...select,
    moved: true
  }, origin, bounds, true), undefined);
});

test("缩放到零宽时还原原选区，移动不能越出图片边界", () => {
  const selection = {
    ...origin,
    width: 250,
    height: 100
  };

  const point = {
    x: 1920,
    y: 1080
  };

  const drag = beginDrag({
    point: origin,
    selection,
    tool: "select"
  });

  const resize = beginDrag({
    point: origin,
    selection,
    direction: "e",
    tool: "select"
  });

  assert.deepEqual(selectionAt(resize, origin, bounds, true), selection);
  assert.deepEqual(selectionAt(drag, point, bounds, true), {
    ...selection,
    x: 1670,
    y: 980
  });
});

test("缩放预览还原原图像素，越界标注限制在选区内", () => {
  const rect = {
    left: 10,
    top: 30,
    width: 960,
    height: 540
  };

  const pointer = {
    clientX: 70,
    clientY: 105
  };

  assert.deepEqual(toPoint(pointer, rect, bounds), origin);
  const area = {
    x: 20,
    y: 100,
    width: 80,
    height: 40
  };

  assert.deepEqual(toPoint(pointer, rect, bounds, area), {
    x: 100,
    y: 140
  });
});

test("图片遮挡先铺不透明底，再居中裁剪素材，反向拖动也不拉伸", () => {
  const cover = {
    width: 300,
    height: 100
  };

  const calls = [];

  const context = {
    save() {
      context.previous = context.fillStyle;
    },
    restore() {
      context.fillStyle = context.previous;
    },
    fillRect(...area) {
      calls.push([
        context.fillStyle,
        ...area
      ]);
    },
    drawImage(...args) {
      calls.push(args);
    }
  };

  const action = beginDrag({
    point: origin,
    selection: bounds,
    tool: {
      cover
    },
    scale: 1
  });

  const mark = extendMark(action.mark, {
    x: 40,
    y: 70
  });

  paint(context, mark);
  assert.equal(context.fillStyle, undefined);
  assert.deepEqual(calls, [
    [
      "#ffffff",
      40,
      70,
      80,
      80
    ],
    [
      cover,
      100,
      0,
      100,
      100,
      40,
      70,
      80,
      80
    ]
  ]);
});

test("原图、水印与图片遮挡只接受支持的图片格式", () => {
  for (const type of [
    "image/png",
    "image/webp",
    "image/jpeg"
  ]) {
    validateSource({
      type
    });
  }

  assert.throws(() => {
    validateSource({
      type: "text/plain"
    });
  }, /PNG/);
});
