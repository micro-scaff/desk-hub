import assert from "node:assert/strict";
import test from "node:test";

import detectPaper from "@/modules/scan/services/detectPaper";
import fullCorners from "@/modules/scan/utils/fullCorners";
import renderScan from "@/modules/scan/services/renderScan";
import scanDefaults from "@/modules/scan/utils/scanDefaults";
import validCorners from "@/modules/scan/utils/validCorners";
import enhance from "@/modules/scan/utils/enhance";
import binarize from "@/modules/scan/utils/binarize";
import findPaper from "@/modules/scan/utils/findPaper";
import rectify from "@/modules/scan/utils/rectify";
import skewAngle from "@/modules/scan/utils/skewAngle";

function frame(width, height, pixel) {
  const data = new Uint8ClampedArray(width * height * 4);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      data.set([
        ...pixel(x, y),
        255
      ], 4 * (y * width + x));
    }
  }

  return {
    width,
    height,
    data
  };
}

function sample({
  width, data
}, x, y) {
  const offset = (y * width + x) * 4;

  return [
    ...data.subarray(offset, offset + 3)
  ];
}

const sheet = [
  {
    x: 50,
    y: 40
  },
  {
    x: 165,
    y: 30
  },
  {
    x: 215,
    y: 270
  },
  {
    x: 20,
    y: 295
  }
];

function photographed(paper, desk, corners = sheet) {
  return frame(240, 320, (x, y) => {
    const inside = corners.every((a, i) => {
      const b = corners[(i + 1) % 4];

      return (x - a.x) * (b.y - a.y) < (y - a.y) * (b.x - a.x);
    });

    const text = x > 65 && x < 160 && y > 80 && y < 250 && y % 13 < 2;

    const tone = inside ? (text ? 25 : paper(x, y)) : desk(x, y);

    return [
      tone,
      tone,
      tone
    ];
  });
}

function expectSheet(source) {
  const corners = findPaper(source);

  assert.ok(corners);
  assert.equal(validCorners(corners), true);

  for (const [
    index,
    point
  ] of corners.entries()) {
    assert.ok(Math.abs(point.x * source.width - sheet[index].x) < 4);
    assert.ok(Math.abs(point.y * source.height - sheet[index].y) < 4);
  }
}

test("斜拍纸张带阴影和文字，桌面有浅色纹理与高光，仍返回原图顺时针四角", () => {
  expectSheet(photographed(x => {
    return 250 - x / 3;
  }, (x, y) => {
    return ((x + y) % 48 < 4 ? 250 : 80);
  }));
});

test("浅色桌面上的白纸亮度差很小，支持纸内外同步偏暗或纸张略暗", () => {
  expectSheet(photographed(x => {
    return 240 - x / 5;
  }, x => {
    return 230 - x / 5;
  }));
  expectSheet(photographed(() => {
    return 234;
  }, () => {
    return 248;
  }));
});

test("未识别到纸张四边时保留整图，拒绝交叉、退化和越界的手动顶点", () => {
  const blank = photographed(() => {
    return 244;
  }, () => {
    return 244;
  });

  assert.equal(findPaper(blank), null);
  assert.equal(rectify(blank, scanDefaults), blank);
  const [
    a,
    b,
    c,
    d
  ] = fullCorners;

  assert.equal(validCorners([
    a,
    b,
    c,
    d
  ]), true);
  assert.equal(validCorners([
    a,
    c,
    b,
    d
  ]), false);
  assert.equal(validCorners([
    a,
    a,
    c,
    d
  ]), false);
  assert.equal(validCorners([
    {
      x: -0.1,
      y: 0
    },
    b,
    c,
    d
  ]), false);
  assert.throws(() => {
    return rectify(blank, {
      ...scanDefaults,
      corners: [
        b,
        a,
        c,
        d
      ]
    });
  }, /四个角/);
});

test("透视映射拉直斜拍的四条边，关闭透视使用外接框，完整选区逐像素一致", t => {
  Object.defineProperty(globalThis, "ImageData", {
    value: class {
      constructor(width, height) {
        this.width = width;
        this.height = height;
        this.data = new Uint8ClampedArray(width * height * 4);
      }
    },
    configurable: true
  });
  t.after(() => {
    delete globalThis.ImageData;
  });
  const source = photographed(() => {
    return 241;
  }, () => {
    return 10;
  });

  const corners = sheet.map(({
    x, y
  }) => {
    return {
      x: x / source.width,
      y: y / source.height
    };
  });

  const scan = rectify(source, {
    ...scanDefaults,
    corners
  });

  const crop = rectify(source, {
    ...scanDefaults,
    corners,
    perspective: false
  });

  assert.equal(crop.width, 195);
  assert.equal(crop.height, 265);
  assert.equal(sample(crop, 5, 5)[0], 10);

  for (const x of [
    5,
    scan.width - 5
  ]) {
    for (const y of [
      5,
      scan.height - 5
    ]) {
      assert.equal(sample(scan, x, y)[0], 241);
    }
  }

  const entire = rectify(source, {
    ...scanDefaults,
    corners: fullCorners
  });

  assert.deepEqual(entire.data, source.data);
});

test("彩色增强提亮阴影和暖光纸面，保留红章、蓝色签字与浅色笔迹", () => {
  const source = frame(160, 96, x => {
    const light = 154 + x / 3;

    return [
      light * 1.15,
      light,
      light * 0.85
    ];
  });

  const inks = [
    [
      213,
      16,
      35
    ],
    [
      13,
      12,
      200
    ],
    [
      183,
      206,
      244
    ]
  ];

  for (const [
    x,
    rgb
  ] of inks.entries()) {
    source.data.set(rgb, x * 4);
  }

  enhance(source, {
    ...scanDefaults,
    clarity: 0
  });

  for (const [
    x,
    rgb
  ] of inks.entries()) {
    assert.deepEqual(sample(source, x, 0), rgb);
  }

  assert.ok(Math.min(...sample(source, 10, 24)) >= 240);
  assert.ok(Math.min(...sample(source, 140, 48)) >= 240);
});

test("原色模式不修改颜色，灰度和纯黑白可分别输出，清晰度调节改变字边", () => {
  const source = frame(80, 80, x => {
    return (x < 40 ? [
      70,
      75,
      85
    ] : [
      215,
      226,
      216
    ]);
  });

  const original = structuredClone(source);

  enhance(source, {
    ...scanDefaults,
    mode: "original"
  });
  assert.deepEqual(source.data, original.data);
  const gray = {
    ...scanDefaults,
    mode: "gray",
    shadow: 0,
    white: 0
  };

  enhance(original, {
    ...gray,
    clarity: 0
  });
  enhance(source, {
    ...gray,
    clarity: 85
  });
  assert.ok(sample(source, 39, 30)[0] < sample(original, 39, 30)[0]);
  assert.equal(new Set(sample(source, 64, 30)).size, 1);
  enhance(source, {
    ...gray,
    mode: "mono"
  });
  binarize(source);
  assert.deepEqual(sample(source, 5, 30), [
    0,
    0,
    0
  ]);
  assert.deepEqual(sample(source, 64, 30), [
    255,
    255,
    255
  ]);
});

test("纯黑白在旋转插值后将所有灰阶收敛为两色，纸张边界保持不透明", () => {
  const rotated = frame(256, 2, x => {
    return [
      x,
      x,
      x
    ];
  });

  binarize(rotated);
  assert.deepEqual(new Set(rotated.data), new Set([
    0,
    255
  ]));
  assert.equal(rotated.data[165 * 4], 0);
  assert.equal(rotated.data[166 * 4], 255);
  assert.equal(rotated.data[3], 255);
});

test("红色文字的倾斜行与黑字一样能被纠偏，原始色彩不变", () => {
  const slope = Math.tan(4 * Math.PI / 180);

  const source = frame(650, 390, (x, y) => {
    const line = y - Math.round(slope * x);

    return line >= 20 && line <= 300 && line % 22 < 4 ? [
      220,
      21,
      21
    ] : [
      255,
      255,
      255
    ];
  });

  const original = new Uint8ClampedArray(source.data);

  assert.equal(skewAngle(source), -4);
  assert.deepEqual(source.data, original);
});

test("取消后不再创建扫描识别和渲染任务", async () => {
  const signal = AbortSignal.abort();

  await assert.rejects(detectPaper(new Blob(), signal), {
    name: "AbortError"
  });
  await assert.rejects(renderScan(new Blob(), scanDefaults, signal), {
    name: "AbortError"
  });
});
