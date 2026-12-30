import assert from "node:assert/strict";
import test from "node:test";

import cards from "@/modules/id-layout/utils/cards";
import scanDefaults from "@/modules/scan/utils/scanDefaults";
import skewAngle from "@/modules/scan/utils/skewAngle";
import signaturePixels from "@/modules/signature/utils/signaturePixels";
import layout from "@/modules/stitch/utils/layout";

const source = [
  {
    width: 400,
    height: 200
  },
  {
    width: 100,
    height: 200
  },
  {
    width: 200,
    height: 200
  }
];

test("纵横拼接保留原图比例并给相邻图片保留一次间距", () => {
  const options = {
    gap: 5,
    scale: 50,
    columns: 2
  };

  const vertical = layout(source, {
    ...options,
    direction: "vertical"
  });

  const horizontal = layout(source, {
    ...options,
    direction: "horizontal"
  });

  assert.equal(vertical.width, 200);
  assert.equal(vertical.height, 710);
  assert.equal(vertical.boxes[1].y, 105);
  assert.equal(horizontal.width, 360);
  assert.equal(horizontal.height, 100);
  assert.equal(horizontal.boxes[2].x, 260);
});

test("网格最后一行不足时保留空位，窄图居中不裁剪", () => {
  const result = layout(source, {
    direction: "grid",
    columns: 2,
    gap: 10,
    scale: 100
  });

  assert.equal(result.width, 810);
  assert.equal(result.height, 410);
  assert.deepEqual(result.boxes[1], {
    x: 560,
    y: 0,
    width: 100,
    height: 200
  });
  assert.deepEqual(result.boxes[2], {
    x: 100,
    y: 210,
    width: 200,
    height: 200
  });
});

function paper(width, height, shade = 255) {
  const data = new Uint8ClampedArray(width * height * 4).fill(shade);

  for (let i = 3; i < data.length; i += 4) {
    data[i] = 255;
  }

  return {
    width,
    height,
    data
  };
}

test("扫描增强提亮灰色纸张，黑白模式保留深色笔迹与透明空白", async t => {
  const frame = paper(160, 100, 150);

  const reply = Promise.withResolvers();

  let receive;

  t.after(() => {
    delete globalThis.addEventListener;
    delete globalThis.postMessage;
    delete globalThis.createImageBitmap;
    delete globalThis.OffscreenCanvas;
  });
  Object.assign(globalThis, {
    addEventListener(type, listener) {
      assert.equal(type, "message");
      receive = listener;
    },
    postMessage: reply.resolve,
    async createImageBitmap(image) {
      return {
        ...image,
        close: t.mock.fn()
      };
    },
    OffscreenCanvas: class {
      fillStyle;

      pixels;

      constructor(width, height) {
        this.width = width;
        this.height = height;
      }

      getContext() {
        return this;
      }

      fillRect(x, y, width, height) {
        assert.equal(this.fillStyle, "#fff");
        this.pixels = paper(width, height);
      }

      drawImage({
        data
      }) {

        // 样本只含全透明和不透明像素，透明处保留画布底色。
        for (let i = 0; i < data.length; i += 4) {
          if (data[i + 3] === 255) {
            this.pixels.data.set(data.subarray(i, i + 4), i);
          }
        }
      }

      getImageData() {
        return this.pixels;
      }
    }
  });
  await import("@/modules/scan/workers/scanWorker");
  frame.data.fill(40, 0, 3);
  frame.data.fill(0, 4, 8);
  receive({
    data: {
      file: frame,
      edge: frame.width,
      options: {
        ...scanDefaults,
        auto: false,
        mode: "mono",
        clarity: 0
      }
    }
  });

  const {
    error, result
  } = await reply.promise;

  assert.equal(error, undefined);
  assert.deepEqual(result.data.subarray(0, 4), Uint8ClampedArray.of(0, 0, 0, 255));
  assert.ok(result.data.subarray(4).every(value => {
    return value === 255;
  }));
});

test("倾斜的行向相反方向旋转，横放的扫描件也能估计倾角", () => {
  const frame = paper(650, 340);

  const rotated = paper(340, 650);

  const slope = Math.tan((4 * Math.PI) / 180);

  for (let x = 0; x < 640; x++) {
    for (let line = 20; line < 280; line += 30) {
      const y = line + Math.round(x * slope);

      frame.data[4 * (y * 650 + x)] = 0;
      rotated.data[4 * ((649 - x) * 340 + y)] = 0;
    }
  }

  assert.equal(skewAngle(frame), -4);
  assert.equal(skewAngle(rotated, 1), -4);
  assert.equal(skewAngle(paper(200, 200)), 0);
});

test("签名去除白纸、保留已有半透明度，裁边不越界", () => {
  const frame = paper(100, 100);

  frame.data.set([
    8,
    20,
    55,
    128
  ], 0);
  const bounds = signaturePixels(frame, 185, "#123456");

  assert.deepEqual(bounds, {
    x: 0,
    y: 0,
    width: 3,
    height: 3
  });
  assert.equal(frame.data[0], 18);
  assert.equal(frame.data[2], 86);
  assert.equal(frame.data[3], 128);
  assert.equal(frame.data[7], 0);
  assert.throws(() => {
    signaturePixels(paper(10, 10), 200, "");
  }, /没有找到笔迹/);
});

test("证件排版调整顺序后旋转角度跟随原图，独立保留竖图的自动转向", async t => {
  const angles = [];

  const context = {
    fillRect: t.mock.fn(),
    translate: t.mock.fn(),
    drawImage: t.mock.fn(),
    save: t.mock.fn(),
    restore: t.mock.fn(),
    rotate(angle) {
      angles.push(angle);
    }
  };

  t.after(() => {
    delete globalThis.document;
    delete globalThis.createImageBitmap;
  });
  Object.defineProperties(globalThis, {
    document: {
      configurable: true,
      value: {
        createElement() {
          return {
            getContext() {
              return context;
            }
          };
        }
      }
    },
    createImageBitmap: {
      configurable: true,
      value(blob) {
        return {
          ...blob,
          close: t.mock.fn()
        };
      }
    }
  });

  const items = [
    {
      id: "vertical",
      blob: {
        width: 90,
        height: 140
      }
    },
    {
      id: "horizontal",
      turns: 2,
      blob: {
        width: 140,
        height: 90
      }
    }
  ];

  const {
    signal
  } = new AbortController();

  await cards(items, "", signal);
  await cards(items.toReversed(), "", signal);
  assert.deepEqual(angles, [
    Math.PI / 2,
    Math.PI,
    Math.PI,
    Math.PI / 2
  ]);
});
