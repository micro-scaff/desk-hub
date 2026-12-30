import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import kinds from "@/shared/avatar/kinds";

/**
 * 逐格检查透明度，容忍毛尖的微弱半透明像素。
 * @param pixels 提取出的透明度通道字节。
 * @param width 整幅图集的像素宽度。
 * @param size 单个正方形画格的边长。
 * @param start 当前画格在首行的起始偏移。
 * @returns 有效像素占比与轮廓到画格边缘的最小距离。
 */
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

test("八种宠物全身预览保留透明边距，头像允许切近但必须保留透明区域", async () => {
  await Promise.all(kinds.map(async kind => {
    await check(`${kind}/preview.png`);

    const icon = sharp(`src/modules/pets/assets/${kind}/avatar.png`);

    const {
      width, height, hasAlpha
    } = await icon.metadata();

    assert.ok(hasAlpha && height === 256 && width === height, kind);

    const alpha = await icon.extractChannel("alpha").raw().toBuffer();

    const {
      area
    } = measure(alpha, width, height, 0);

    assert.ok(area > 0.5 && area < 0.93, kind);
  }));
});

test("庭院的照顾图标保留三个独立透明区域", async () => {
  await check("garden/care.webp", 3, 46);
});
