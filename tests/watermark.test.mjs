import assert from "node:assert/strict";
import test from "node:test";

import {
  paint,
  paintWatermark
} from "@/modules/screenshot/utils/drawing";

const bounds = {
  x: 23,
  y: 31,
  width: 640,
  height: 240
};

const image = {
  width: 120,
  height: 60
};

const mark = {
  content: "内部资料",
  color: "#8050c7",
  size: 0.5,
  angle: 0,
  opacity: 0.35,
  position: {
    x: 0,
    y: 1
  },
  tiled: false
};

// 记录每次落印时的坐标、裁剪和样式，位置与缩放仍由真实绘制函数计算。
function render(draw) {
  const stack = [];

  const stamps = [];

  let path;

  const ctx = {
    x: 0,
    y: 0,
    radians: 0,
    zoom: 1,
    globalAlpha: 1,
    fillStyle: "#123456",
    area: null,
    save() {
      stack.push({
        ...ctx
      });
    },
    restore() {
      Object.assign(ctx, stack.pop());
    },
    beginPath() {
      path = null;
    },
    rect(x, y, width, height) {
      path = {
        x: ctx.x + x,
        y: ctx.y + y,
        width,
        height
      };
    },
    clip() {
      ctx.area = path;
    },
    translate(x, y) {
      ctx.x += x;
      ctx.y += y;
    },
    rotate(angle) {
      ctx.radians += angle;
    },
    scale(x, y) {
      assert.equal(x, y);
      ctx.zoom *= x;
    },
    measureText() {
      return {
        width: 290
      };
    }
  };

  for (const kind of [
    "strokeText",
    "fillText",
    "drawImage"
  ]) {
    ctx[kind] = (...args) => {
      stamps.push({
        ...ctx,
        kind,
        args
      });
    };
  }

  const original = Object.entries(ctx);

  draw(ctx);
  assert.equal(stack.length, 0);

  for (const [
    key,
    value
  ] of original) {
    assert.equal(ctx[key], value, `绘制后应还原 ${key}`);
  }

  return stamps;
}

test("左下角文字水印的描边和填充对齐，绘制范围限制在选区内", () => {
  const stamps = render(ctx => {
    paintWatermark(ctx, bounds, mark);
  });

  assert.equal(stamps.length, 2);
  assert.equal(stamps[0].kind, "strokeText");
  assert.equal(stamps[1].kind, "fillText");
  assert.equal(stamps[1].fillStyle, mark.color);

  for (const stamp of stamps) {
    assert.equal(stamp.args[0], mark.content);
    assert.equal(stamp.args[1], 0);
    assert.equal(stamp.args[2], 0);
    assert.deepEqual(stamp.area, bounds);
    assert.equal(stamp.globalAlpha, mark.opacity);
    assert.equal(stamp.x, bounds.x + 150);
    assert.equal(stamp.y, bounds.y + bounds.height - 60);
  }
});

test("标注回放时按旋转后的宽高限制右上角图片水印，保留原图比例", () => {
  const stamps = render(ctx => {
    paint(ctx, {
      tool: "watermark",
      bounds,
      watermark: {
        ...mark,
        content: image,
        size: 0.25,
        position: {
          x: 1,
          y: 0
        },
        angle: 90
      }
    });
  });

  assert.equal(stamps.length, 1);
  const stamp = stamps.at(0);

  assert.equal(stamp.kind, "drawImage");
  assert.equal(stamp.args[0], image);
  assert.equal(stamp.args[1], -image.width / 2);
  assert.equal(stamp.args[2], -image.height / 2);
  assert.equal(stamp.radians, Math.PI / 2);
  assert.equal(stamp.zoom, 0.5);
  assert.equal(stamp.x, bounds.x + bounds.width - image.height / 4);
  assert.equal(stamp.y, bounds.y + image.width / 4);
});

test("超长选区平铺水印以中心为锚点，限制数量并裁剪边缘", () => {
  const box = {
    ...bounds,
    width: 16_000
  };

  const stamps = render(ctx => {
    paintWatermark(ctx, box, {
      ...mark,
      content: image,
      angle: -30,
      size: 0.05,
      tiled: true
    });
  });

  // 最小尺寸下，横向限制为 16 个间隔，纵向中心和上下各 7 枚，共 15 行。
  assert.equal(stamps.length, 17 * 15);
  const center = stamps.at(Math.floor(stamps.length / 2));

  assert.equal(center.x, box.x + box.width / 2);
  assert.equal(center.y, box.y + box.height / 2);

  for (const stamp of stamps) {
    assert.deepEqual(stamp.area, box);
    assert.equal(stamp.radians, -Math.PI / 6);
    assert.equal(stamp.zoom, center.zoom);
  }
});
