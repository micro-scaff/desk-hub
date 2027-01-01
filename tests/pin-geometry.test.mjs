/**
 * 验证贴图初始布局、调整尺寸与跨屏定位。
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  initialLayout,
  zoomLayout
} from "@/modules/screenshot/main/pin/geometry";

const workArea = {
  x: -1440,
  y: -180,
  width: 1440,
  height: 900
};

const size = {
  width: 800,
  height: 480
};

const anchor = {
  x: -1080,
  y: 90,
  width: 400,
  height: 240
};

test("高分屏选区使用副屏的全局逻辑坐标，框选后贴在原位", () => {
  assert.deepEqual(initialLayout(size, workArea, anchor), {
    scale: 0.5,
    bounds: anchor
  });
});

test("贴近菜单栏和屏幕边缘时首次显示完整，输入的选区保持不变", () => {
  const corner = Object.freeze({
    ...anchor,
    x: -250,
    y: -208
  });

  const layout = initialLayout(size, workArea, corner);

  assert.deepEqual(layout.bounds, {
    ...anchor,
    x: -400,
    y: -180
  });
});

test("普通图片居中，较大图片按整个工作区的四分之三等比例缩小", () => {
  assert.deepEqual(initialLayout(size, workArea), {
    scale: 1,
    bounds: {
      x: -1120,
      y: 30,
      ...size
    }
  });

  const large = initialLayout({
    width: 2880,
    height: 1440
  }, workArea);

  assert.equal(large.scale, 0.375);
  assert.deepEqual(large.bounds, {
    x: -1260,
    y: 0,
    width: 1080,
    height: 540
  });
});

test("以光标为锚点放大后可等比例还原，中心缩放不改变窗口中心", () => {
  const cursor = {
    x: -980,
    y: 270
  };

  const zoomed = zoomLayout(size, anchor, workArea, 1, cursor);

  assert.deepEqual(zoomed.bounds, {
    x: -1180,
    y: -90,
    ...size
  });
  assert.deepEqual(zoomLayout(size, zoomed.bounds, workArea, 0.5, cursor).bounds, anchor);
  assert.deepEqual(zoomLayout(size, anchor, workArea, 1).bounds, {
    x: -1280,
    y: -30,
    ...size
  });
});

test("极小选区可操作，逐步缩放并还原时保留浮点比例", () => {
  const dot = {
    width: 3,
    height: 2
  };

  const first = initialLayout(dot, workArea);

  const next = zoomLayout(dot, first.bounds, workArea, first.scale * 1.12);

  assert.ok(first.bounds.height >= 48);
  assert.equal(next.scale, first.scale * 1.12);
  assert.ok(next.bounds.width > first.bounds.width);
  assert.deepEqual(zoomLayout(dot, next.bounds, workArea, first.scale), first);
});

test("细长图始终按长边缩放，不拉长短边图像，缩放上限避免生成巨型窗口", () => {
  const tall = {
    width: 12,
    height: 16_000
  };

  const first = initialLayout(tall, workArea);

  const maximum = zoomLayout(tall, first.bounds, workArea, 99);

  assert.equal(first.bounds.height, 675);
  assert.equal(first.bounds.width, 48);
  assert.equal(first.scale, 675 / tall.height);
  assert.equal(maximum.bounds.height, workArea.height * 4);
  assert.equal(maximum.bounds.width, 48);
  assert.equal(maximum.scale, maximum.bounds.height / tall.height);
});

test("从显示器外缩小或大幅放大时保留可抓取区域，窗口不能无限长大", () => {
  const offscreen = {
    ...anchor,
    x: 2000,
    y: -2000
  };

  const reduced = zoomLayout(size, offscreen, workArea, 0);

  const enlarged = zoomLayout(size, offscreen, workArea, 1000);

  for (const {
    bounds
  } of [
      reduced,
      enlarged
    ]) {
    assert.ok(bounds.x <= workArea.x + workArea.width - 48);
    assert.ok(bounds.y + bounds.height >= workArea.y + 48);
    assert.ok(bounds.width >= 48 && bounds.height >= 48);
    assert.ok(bounds.width * bounds.height < 8_010_000);
    assert.ok(Object.values(bounds).every(value => {
      return Number.isSafeInteger(value);
    }));
  }
});
