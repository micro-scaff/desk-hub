/** 独立验证猫咪分件和蒙版的导出路径及无损内容。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import {
  globSync,
  readFileSync
} from "node:fs";
import {
  basename,
  join
} from "node:path";

/**
 * 使用相同的无损压缩设置核验分件内容。
 * @param png 保留的透明 PNG 路径。
 * @param webp 对应的无损 WebP 路径。
 * @returns {Promise<void>} 两份图像匹配时完成。
 */
async function compare(png: string, webp: string): Promise<void> {
  const expected = await sharp(png).webp({
    lossless: true,
    effort: 2
  }).toBuffer();

  assert.ok(expected.equals(readFileSync(webp)), `${webp} 与分件不一致`);
}

/**
 * 按阶段核对透明 PNG 和无损 WebP，防止分件丢失、重名或导出路径改变。
 * @param root 隔离制图指定的临时分件目录。
 * @returns {Promise<void>} 三个阶段的全部分件校验完成。
 */
export default async function checkCatLayers(root: string): Promise<void> {
  const checks: Promise<void>[] = [];

  for (const stage of [
    "kitten",
    "junior",
    "adult"
  ]) {
    const cwd = join(root, stage);

    const layers = globSync("layers/*.webp", {
      cwd
    });

    const masks = globSync("masks/*.webp", {
      cwd
    });

    assert.equal(layers.length, 40, stage);
    assert.equal(masks.length, 24, stage);
    const names = new Set(globSync("*.png", {
      cwd
    }));

    for (const file of [
      ...layers,
      ...masks
    ]) {
      const name = `${basename(file, ".webp")}.png`;

      assert.ok(names.delete(name), `${stage} 的 ${name} 缺失或重复`);
      checks.push(compare(join(cwd, name), join(cwd, file)));
    }

    assert.equal(names.size, 0, stage);
  }

  await Promise.all(checks);
  console.info("猫咪三龄 192 个分件及蒙版与 PNG 逐一匹配");
}
