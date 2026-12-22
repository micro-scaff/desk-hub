import assert from "node:assert/strict";
import test from "node:test";

import toolbarPosition from "@/shared/capture/components/Editor/toolbarPosition";
import {
  beginDrag,
  extendMark,
  selectionAt
} from "@/shared/capture/utils/drag";
import {
  paint,
  validateSource
} from "@/shared/capture/utils/drawing";
import {
  toPoint
} from "@/shared/capture/utils/geometry";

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

test("全局截图按显示比例定位平铺工具栏，窄屏换行时与尺寸按钮分开", () => {
  const box = {
    x: 100,
    y: 600,
    width: 600,
    height: 540
  };

  const wide = toolbarPosition(box, 2560, 1440, {
    innerWidth: 1280,
    innerHeight: 720
  });

  assert.equal(wide.position["--selection-right"], "350px");
  assert.equal(wide.position.top, 582);
  assert.ok(wide.controlsTop + 34 < 300);

  const narrow = toolbarPosition(box, 1600, 1440, {
    innerWidth: 800,
    innerHeight: 720
  });

  assert.equal(narrow.position.bottom, 432);
  assert.ok(narrow.controlsTop > 300);
});

test("贴边小选区的尺寸按钮不被工具栏覆盖，整屏选区的工具栏留在窗口内", () => {
  const viewport = {
    innerWidth: 800,
    innerHeight: 600
  };

  const small = {
    x: 0,
    y: 2,
    width: 80,
    height: 8
  };

  const top = toolbarPosition(small, 800, 600, viewport);

  assert.ok(top.position.top > top.controlsTop + 34);

  const bottom = toolbarPosition({
    ...small,
    y: 592
  }, 800, 600, viewport);

  assert.ok(600 - bottom.position.bottom < bottom.controlsTop);
  assert.ok(bottom.controlsTop + 34 <= 600);
  assert.equal(toolbarPosition(bounds, 1920, 1080, viewport).position.bottom, 12);
});

test("属性栏展开超过下方空间时以实测高度重新放置工具栏", () => {
  const viewport = {
    innerWidth: 710,
    innerHeight: 600
  };

  const box = {
    x: 100,
    y: 300,
    width: 300,
    height: 120
  };

  const compact = toolbarPosition(box, 710, 600, viewport, 140);

  const expanded = toolbarPosition(box, 710, 600, viewport, 198);

  assert.equal(compact.position.top, 432);
  assert.equal(expanded.position.bottom, 312);
  assert.ok(600 - expanded.position.bottom - 198 >= 12);
  assert.ok(expanded.controlsTop > box.y);
});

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
