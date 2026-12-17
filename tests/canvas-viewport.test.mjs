import assert from "node:assert/strict";
import test from "node:test";

import {
  beginDrag,
  trackDrag
} from "@/modules/screenshot/utils/drag";
import canvasViewport from "@/modules/screenshot/utils/geometry/canvasViewport";
import {
  toPoint
} from "@/modules/screenshot/utils/geometry";

const image = {
  x: 0,
  y: 0,
  width: 1440,
  height: 4320
};

const space = {
  width: 720,
  height: 540
};

test("适宽允许长图纵向滚动，整图受可视高度限制，手动缩放不随窗口宽度变化", () => {
  const fit = canvasViewport(image, space, "width");

  assert.equal(fit.width, 720);
  assert.equal(fit.height, 2160);
  assert.equal(fit.scale, 0.5);
  const all = canvasViewport(image, space, "all");

  assert.equal(all.height, 540);
  assert.equal(all.width, 180);
  const wider = {
    ...space,
    width: 960
  };

  assert.equal(canvasViewport(image, wider, "width").height, 2880);
  assert.equal(canvasViewport(image, wider, 1).width, image.width);
  assert.equal(canvasViewport(image, space, 1).height, image.height);
});

test("缩放按钮分级变化，超长图整图可小于 10%，仍能恢复放大", () => {
  const view = canvasViewport(image, space, 1);

  assert.equal(view.smaller, 0.8);
  assert.equal(view.larger, 1.25);
  assert.equal(canvasViewport(image, space, 0.1).smaller, undefined);
  assert.equal(canvasViewport(image, space, 2.8).larger, 3);
  assert.equal(canvasViewport(image, space, 3).larger, undefined);
  const tiny = canvasViewport({
    ...image,
    height: 12_000
  }, space, "all");

  assert.equal(tiny.smaller, undefined);
  assert.equal(tiny.larger, 0.1);
});

test("缩放后边拖拽边滚动，起点和终点均换算为对应时刻的原图像素", () => {
  const rect = {
    left: 20,
    top: -400,
    ...canvasViewport(image, space, "width")
  };

  const start = toPoint({
    clientX: 110,
    clientY: 100
  }, rect, image);

  const marks = [];

  const tracker = trackDrag({
    action: beginDrag({
      tool: "rectangle",
      point: start,
      selection: image,
      scale: 1 / rect.scale,
      color: "#333"
    }),
    rect: () => {
      return {
        ...rect
      };
    },
    bounds: image,
    commit: mark => {
      marks.push(mark);
    }
  }, {});

  rect.top = -900;
  tracker.update({
    clientX: 190,
    clientY: 300
  }, true);
  assert.deepEqual(marks[0].points, [
    {
      x: 180,
      y: 1000
    },
    {
      x: 340,
      y: 2400
    }
  ]);
});

test("裁剪全图时允许直接框选，手柄优先，单击仍保留原图，浮层维持移动", () => {
  const params = {
    tool: "select",
    point: {
      x: 10,
      y: 30
    },
    selection: image,
    scale: 1,
    color: "#333"
  };

  const action = beginDrag({
    ...params,
    redraw: true
  });

  assert.equal(action.type, "select");
  assert.equal(beginDrag({
    ...params,
    redraw: true,
    direction: "se"
  }).type, "resize");
  assert.equal(beginDrag(params).type, "move");
  const results = [];

  for (const end of [
    {
      clientX: 10,
      clientY: 30
    },
    {
      clientX: 110,
      clientY: 230
    }
  ]) {
    const tracker = trackDrag({
      action,
      rect: {
        left: 0,
        top: 0,
        ...image
      },
      bounds: image,
      select: value => {
        results.push(value);
      }
    }, {});

    tracker.update(end, true);
  }

  assert.deepEqual(results, [
    image,
    {
      x: 10,
      y: 30,
      width: 100,
      height: 200
    }
  ]);
});
