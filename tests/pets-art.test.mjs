import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

/** 逐格检查透明度，容忍毛尖的微弱半透明像素。 */
function measure(pixels, width, size, start) {
  let margin = size;

  let filled = 0;

  for (let i = 0; i < size * size; i++) {
    const y = Math.floor(i / size);

    const x = i % size;

    if (pixels[start + y * width + x] < 24) {
      continue;
    }

    margin = Math.min(margin, x, y, size - 1 - x, size - 1 - y);
    filled++;
  }

  return {
    area: filled / (size * size),
    margin
  };
}

async function check(file, columns = 1, minimum = 480) {
  const input = sharp(`src/modules/pets/assets/${file}`);

  const {
    width, height, hasAlpha
  } = await input.metadata();

  assert.ok(hasAlpha && height >= minimum && width === columns * height, file);

  const pixels = await input.extractChannel("alpha").raw().toBuffer();

  for (let col = 0; col < columns; col++) {
    const label = `${file} 第 ${col + 1} 格`;

    const {
      area, margin
    } = measure(pixels, width, height, col * height);

    assert.ok(area >= 0.18 && area <= 0.8, `${label} 内容缺失、太小或背景不透明`);
    assert.ok(margin >= 2, `${label} 内容贴边或串帧`);
  }
}

test("卡通 2D 预览图留出透明边距，避免毛发或脚爪裁切", async () => {
  await Promise.all([
    check("2D/cat.png"),
    check("2D/dog.png")
  ]);
});

test("庭院的照顾图标保留三个独立透明区域", async () => {
  await check("garden/care.webp", 3, 46);
});
