import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

/** 逐格检查透明度，容忍毛尖的微弱半透明像素。 */
function measure(pixels, width, size, start) {
  let bottom = 0;

  let margin = size;

  let filled = 0;

  for (let i = 0; i < size * size; i++) {
    const y = Math.floor(i / size);

    const x = i % size;

    if (pixels[start + y * width + x] < 24) {
      continue;
    }

    bottom = y;
    margin = Math.min(margin, x, y, size - 1 - x, size - 1 - y);
    filled++;
  }

  const area = filled / (size * size);

  return {
    area,
    margin,
    bottom
  };
}

async function check(file, cols = 1, rows = 1) {
  const input = sharp(`src/modules/pets/assets/${file}`);

  const {
    width, height, hasAlpha
  } = await input.metadata();

  const size = width / cols;

  assert.ok(hasAlpha && size >= 480 && Number.isSafeInteger(size) && height === rows * size, file);

  const pixels = await input.extractChannel("alpha").raw().toBuffer();

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const label = `${file} 第 ${row + 1} 行第 ${col + 1} 格`;

      const {
        area, bottom, margin
      } = measure(pixels, width, size, (row * width + col) * size);

      assert.ok(area >= 0.18 && area <= 0.8, `${label} 角色缺失、太小或背景不透明`);
      assert.ok(margin >= 2, `${label} 内容贴边或串帧`);

      if (cols > 1) {
        const baseline = file.endsWith("running.webp") && col === 0 ? 0.87 : 0.97;

        assert.ok(Math.abs(bottom / size - baseline) < 0.012, `${label} 偏离预期落地或腾空位置`);
      }
    }
  }
}

test("图片、2D 和 3D 默认立绘留出透明边距，避免毛发或脚爪裁切", async () => {
  await Promise.all([
    "图片",
    "2D",
    "3D"
  ].flatMap(folder => {
    return [
      check(`${folder}/cat.png`),
      check(`${folder}/dog.png`)
    ];
  }));
});

test("经典与水彩图集保留四列两行独立透明帧，散步脚底齐平且奔跑首帧腾空", async () => {
  await check("图片/companions.webp", 4, 2);
  await check("图片/running.webp", 4, 2);
  await check("图片/walking.webp", 4, 2);
});
