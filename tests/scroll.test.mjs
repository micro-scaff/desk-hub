/**
 * 用已知像素的模拟长图验证接缝、回滚与跨格式取屏。
 */
import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import controlBounds from "@/modules/scroll/main/controlBounds";
import createStrip from "@/modules/scroll/main/createStrip";
import findOffset from "@/modules/scroll/main/findOffset";
import overlayBitmap from "@/platform/screens/overlayBitmap";

const box = {
  x: 13,
  y: 21,
  width: 128,
  height: 240
};

// 生成可复现的彩色长图。每行引入独立纹理，同时保留横向变化来检查裁剪起点。
function documentImage(width, height, repeated = false) {
  const pixels = Buffer.alloc(width * height * 3);

  let seed = 42;

  for (let y = 0; y < height; y++) {
    seed = Math.imul(1_664_525, seed) + 1_013_904_223;

    for (let x = 0; x < width; x++) {
      const offset = (y * width + x) * 3;

      pixels[offset] = seed >>> 24;
      pixels[offset + 1] = seed >>> 16;
      pixels[offset + 2] = x;
    }
  }

  if (repeated) {

    // 第 200 行起重复前 181 行。向上回滚 80 像素和向下移动 120 像素有相同的局部接缝。
    const stride = width * 3;

    pixels.copy(pixels, 200 * stride, 0, 181 * stride);
  }

  return sharp(pixels, {
    raw: {
      width,
      height,
      channels: 3
    }
  });
}

const source = documentImage(160, 900);

test("高分屏副屏位于主屏左侧时，控制条按逻辑坐标避开选区，遮挡行数按原图像素换算", () => {
  const bounds = {
    x: -1280,
    y: -200,
    width: 1280,
    height: 800
  };

  const display = {
    bounds,
    workArea: {
      ...bounds,
      y: -176,
      height: 776
    },
    scaleFactor: 2
  };

  const wide = {
    x: 40,
    y: 60,
    width: 2400,
    height: 600
  };

  const below = controlBounds(display, wide);

  assert.equal(below.skip, 0);
  assert.equal(below.position.x, -835);
  assert.equal(below.position.y, 134);
  const full = controlBounds(display, {
    ...wide,
    height: 1540
  });

  assert.equal(full.position.y, -170);
  assert.equal(full.skip, 100);
  assert.equal(controlBounds(display, {
    ...wide,
    height: 1540,
    width: 220
  }).skip, 0);
});

async function frame(top, covered = 0, input = source) {
  const image = input.clone().extract({
    left: 0,
    top,
    width: 160,
    height: 280
  });

  if (covered) {

    // 用纯红色模拟悬浮控制条，最终拼接结果中不应出现任何被遮挡的像素。
    image.composite([
      {
        input: {
          create: {
            width: box.width,
            height: covered,
            channels: 3,
            background: "red"
          }
        },
        left: box.x,
        top: box.y
      }
    ]);
  }

  return image.png().toBuffer();
}

async function flicker(image, row) {
  return sharp(image).composite([
    {
      input: {
        create: {
          width: 2,
          height: 1,
          channels: 3,
          background: "red"
        }
      },
      left: box.x + 64,
      top: box.y + row
    }
  ]).png().toBuffer();
}

/**
 * 使用 Electron 续帧接口提供的 BGRA 像素，模拟高分屏位图。
 * @param png 选定的屏幕原图。
 * @returns 供拼接器读取的 BMP 数据。
 */
async function bitmap(png) {
  const pixels = await sharp(png).ensureAlpha().raw().toBuffer();

  for (let i = 0; i < pixels.length; i += 4) {
    const red = pixels[i];

    pixels[i] = pixels[i + 2];
    pixels[i + 2] = red;
  }

  return overlayBitmap({
    toBitmap: () => {
      return pixels;
    }
  }, {
    size: {
      width: 80,
      height: 140
    },
    scaleFactor: 2
  });
}

async function expectStrip(strip, height, input = source) {
  const actual = await sharp(await strip.finish()).
      removeAlpha().
      raw().
      toBuffer({
        resolveWithObject: true
      });

  const expected = await input.
      clone().
      extract({
        left: box.x,
        top: box.y,
        width: box.width,
        height
      }).
      raw().
      toBuffer();

  assert.equal(actual.info.width, box.width);
  assert.equal(actual.info.height, height);
  assert.ok(actual.data.equals(expected), "拼接处不应漏行、重行或混入控制条");
}

test("非零起点下连续拼接，重复帧不增加长度，顶部控制条不会进入长图", async () => {
  const covered = 42;

  const first = await frame(0);

  const strip = await createStrip(first, box, covered);

  const next = await frame(97, covered);

  await strip.add(first);
  await strip.add(await frame(0, covered));
  await strip.add(next);
  await strip.add(next);
  await strip.add(await frame(178, covered));
  await expectStrip(strip, box.height + 178);
});

test("顶部 96 像素被遮挡时仍能匹配 240 像素窗口的半屏滚动", async () => {
  const strip = await createStrip(await frame(0), box, 96);

  await strip.add(await frame(120, 96));
  await expectStrip(strip, 360);
});

test("连续手动滚动半页，回滚、再下滚和页底不足半页时位图与 PNG 交替也能无缝拼接", async () => {
  const strip = await createStrip(await frame(0), box, 42);

  assert.ok(strip.preferBitmap);

  const steps = [
    120,
    240,
    360,
    240,
    120,
    240,
    360,
    480,
    600,
    620
  ];

  const images = await Promise.all(steps.map(async top => {
    const png = await frame(top, 42);

    return top === 360 ? png : bitmap(png);
  }));

  for (const image of images) {
    // eslint-disable-next-line no-await-in-loop -- 回滚位置和接缝依赖前一帧的拼接结果。
    assert.match(await strip.add(image), /已截/u);
  }

  await expectStrip(strip, box.height + 620);
});

test("首帧带广色域配置时持续使用 PNG，回滚一整屏仍能对应原位置", async () => {
  async function displayFrame(top) {
    return sharp(await frame(top)).withIccProfile("p3").png().toBuffer();
  }

  const first = await displayFrame(0);

  const strip = await createStrip(first, box, 0);

  assert.equal(strip.preferBitmap, false);
  await strip.add(await displayFrame(120));
  await strip.add(await displayFrame(240));
  assert.match(await strip.add(first), /再向下 240 px/u);
});

test("奇数高度选区按半页向上取整，控制条遮挡接近四成时仍能拼接", async () => {
  const strip = await createStrip(await frame(0), {
    ...box,
    height: 241
  }, 96);

  await strip.add(await frame(121, 96));
  await strip.add(await frame(242, 96));
  await expectStrip(strip, 483);
});

test("回滚帧仅有两像素闪动时，重复段落不能误拼，随后可按半页继续", async () => {
  const repeated = documentImage(160, 900, true);

  const strip = await createStrip(await frame(0, 0, repeated), box, 0);

  await strip.add(await frame(120, 0, repeated));
  await strip.add(await frame(450, 0, repeated));
  const back = await flicker(await frame(40, 0, repeated), 200);

  assert.match(await strip.add(back), /再向下 80 px/u);
  await expectStrip(strip, 360, repeated);
  await strip.add(await frame(160, 0, repeated));
  await strip.add(await frame(280, 0, repeated));
  await expectStrip(strip, 520, repeated);
});

test("回滚后快速向下时，短接缝的局部闪动不应让后续半页都无法续接", async () => {
  const strip = await createStrip(await frame(0), box, 0);

  await strip.add(await frame(120));
  await strip.add(await frame(430));
  await strip.add(await frame(40));
  await strip.add(await flicker(await frame(302), 14));
  await strip.add(await frame(422));
  await expectStrip(strip, 662);
});

test("回滚超过一屏后仅有局部变化，仍能识别已截位置并指引往下滚动", async () => {
  const strip = await createStrip(await frame(0), box, 0);

  await strip.add(await frame(120));
  await strip.add(await frame(240));
  await strip.add(await frame(360));
  const back = await flicker(await frame(0), 127);

  assert.match(await strip.add(back), /再向下 360 px/u);
  await expectStrip(strip, 600);
});

test("白底文档只剩两行横线作参照，不能跳过横线将滚动误判成重复帧", () => {
  const width = 64;

  const pixels = Buffer.alloc(600 * width, 255);

  // 原帧的 331、332 行在滚动后移到 241、242 行，均可能避开等距抽样点。
  pixels.fill(0, 331 * width, 333 * width);
  const first = pixels.subarray(0, 450 * width);

  const next = pixels.subarray(90 * width, 540 * width);

  assert.equal(findOffset(first, next, 0), 90);
});

test("滚动过快或回滚时拒绝错误接缝，回到可匹配区域后仍能继续", async () => {
  const strip = await createStrip(await frame(0), box, 0);

  assert.match(await strip.add(await frame(340)), /未对齐|回滚/u);
  await expectStrip(strip, box.height);
  await strip.add(await frame(120));
  assert.match(await strip.add(await frame(31)), /已截.*向下/u);
  await strip.add(await frame(213));
  await expectStrip(strip, box.height + 213);
});

test("漏拍后回到已截区域，再向下跨过七成屏仍可续接", async () => {
  const strip = await createStrip(await frame(0), box, 0);

  await strip.add(await frame(120));
  assert.match(await strip.add(await frame(430)), /未对齐|回滚/u);
  const message = await strip.add(await frame(40));

  await expectStrip(strip, box.height + 120);
  await strip.add(await frame(302));
  await strip.add(await frame(410));
  await expectStrip(strip, box.height + 410);
  assert.match(message, /已截.*向下 80 px/u);
});

test("重复图案下回滚命中已截区域，不能把回滚的像素当作新内容", async () => {
  const repeated = documentImage(160, 900, true);

  const page = top => {
    return frame(top, 0, repeated);
  };

  const strip = await createStrip(await page(0), box, 0);

  await strip.add(await page(120));
  assert.match(await strip.add(await page(450)), /未对齐|回滚/u);
  const message = await strip.add(await page(40));

  await expectStrip(strip, box.height + 120, repeated);
  assert.match(message, /已截.*向下/u);
  await strip.add(await page(240));
  await expectStrip(strip, box.height + 240, repeated);
});

test("向上回滚两屏后再向下，经过已截范围时只提示方向，越过原末尾才增长", async () => {
  const strip = await createStrip(await frame(0), box, 0);

  await strip.add(await frame(130));
  await strip.add(await frame(260));
  await strip.add(await frame(390));
  await strip.add(await frame(520));
  assert.match(await strip.add(await frame(19)), /已截.*向下 501 px/u);
  assert.match(await strip.add(await frame(245)), /已截.*向下 275 px/u);
  assert.match(await strip.add(await frame(472)), /已截.*向下 48 px/u);
  await expectStrip(strip, box.height + 520);
  await strip.add(await frame(599));
  await expectStrip(strip, box.height + 599);
});

test("顶部控制条遮挡时漏拍、回滚、停留和再次下滚，拼接不重行也不混入控制条", async () => {
  const covered = 42;

  const strip = await createStrip(await frame(0), box, covered);

  await strip.add(await frame(120, covered));
  assert.match(await strip.add(await frame(430, covered)), /未对齐|回滚/u);
  const back = await frame(40, covered);

  assert.match(await strip.add(back), /已截.*向下 80 px/u);
  assert.match(await strip.add(back), /已截.*向下/u);
  await expectStrip(strip, box.height + 120);
  await strip.add(await frame(292, covered));
  assert.match(await strip.add(await frame(220, covered)), /已截.*向下/u);
  await strip.add(await frame(400, covered));
  await expectStrip(strip, box.height + 400);
});

test("滚过起始位置时提示向下，回到起点后可继续拼接", async () => {
  const start = source.clone().extract({
    left: 0,
    top: 120,
    width: 160,
    height: 780
  });

  const strip = await createStrip(await frame(120), box, 0);

  assert.match(await strip.add(await frame(40)), /向下/u);
  await strip.add(await frame(120));
  await strip.add(await frame(195));
  await expectStrip(strip, box.height + 75, start);
});

test("短接缝只有孤立横线或存在多个相同候选时不拼接", () => {
  const width = 64;

  const previous = Buffer.alloc(box.height * width);

  const next = Buffer.alloc(box.height * width, 255);

  next.fill(0, 14 * width, 15 * width);
  next.copy(previous, 192 * width, 0, 48 * width);
  assert.equal(findOffset(previous, next, 0), undefined);

  // 末尾 60 行以 6 行为周期，在多个偏移量上都有完全相同的短接缝。
  for (let y = 0; y < 60; y++) {
    next.fill(y % 6 < 3 ? 100 : 240, y * width, (y + 1) * width);
  }

  next.copy(previous, 180 * width, 0, 60 * width);
  assert.equal(findOffset(previous, next, 0), undefined);
});

test("重复纯色页无新增内容，无法对齐的纯色页保留首帧", async () => {
  const white = sharp({
    create: {
      width: 160,
      height: 280,
      channels: 3,
      background: "white"
    }
  });

  const blank = await white.png().toBuffer();

  const strip = await createStrip(blank, box, 0);

  await strip.add(blank);
  const black = await white.negate().png().toBuffer();

  assert.match(await strip.add(black), /未对齐|回滚/u);
  const result = await sharp(await strip.finish()).
      raw().
      toBuffer();

  assert.equal(result.length, box.width * box.height * 3);
  assert.ok(result.every(pixel => {
    return pixel === 255;
  }));
});

test("超长选区和像素总量超过限制时拒绝创建拼图", async () => {
  const first = await frame(0);

  await assert.rejects(
      createStrip(
          first,
          {
            ...box,
            height: 16_385
          },
          0
      ),
      /分辨率|过高|上限/u
  );
  await assert.rejects(
      createStrip(
          first,
          {
            ...box,
            width: 8000,
            height: 5001
          },
          0
      ),
      /分辨率|过高|上限/u
  );
});
