/** 验证本地 Markdown 图片的命名、转换和目录校验。 */
import sharp from "sharp";

import assert from "node:assert/strict";
import fs from "node:fs/promises";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import images from "@/shared/markdown/main/markdownImages";
import markdownPng from "@/shared/markdown/main/markdownPng";
import markdownImageLimit from "@/shared/markdown/utils/markdownImageLimit";
import isMarkdownImage from "@/shared/markdown/utils/isMarkdownImage";

const sample = "images/20261231235959.png";

async function resources(t) {
  const folder = await fs.mkdtemp(join(tmpdir(), "DeskHub 图片-"));

  t.after(() => {
    return fs.rm(folder, {
      recursive: true,
      force: true
    });
  });

  return join(folder, "resources");
}

function source(width = 8, height = 4) {
  return sharp({
    create: {
      width,
      height,
      channels: 4,
      background: "#ff804080"
    }
  });
}

test("并行保存在 images 下跨年顺延，保留原文件并拒绝非标准子目录", async t => {
  const root = await resources(t);

  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now: new Date(2026, 11, 31, 23, 59, 59).getTime()
  });
  await fs.mkdir(join(root, "images"), {
    recursive: true
  });
  await fs.writeFile(join(root, sample), "原有内容");
  const bytes = new Uint8Array(await source().png().toBuffer());

  const paths = await Promise.all([
    images.save(root, bytes),
    images.save(root, bytes)
  ]);

  assert.deepEqual(paths.toSorted((left, right) => {
    return left.localeCompare(right);
  }), [
    "images/20270101000000.png",
    "images/20270101000001.png"
  ]);
  assert.equal(await fs.readFile(join(root, sample), "utf8"), "原有内容");
  const png = await images.read(root, paths[0]);

  assert.deepEqual(png, await fs.readFile(join(root, paths[0])));
  const pixels = await sharp(png).raw().toBuffer();

  assert.equal(pixels[3], 128);
  const legacy = "imges/20261231235959.png";

  await fs.mkdir(join(root, "imges"));
  await fs.writeFile(join(root, legacy), png);
  await assert.rejects(images.read(root, legacy), /路径无效/u);
  assert.deepEqual(await fs.readFile(join(root, legacy)), png);
});

test("JPEG 应用 EXIF 方向、丢弃元数据，WebP 转 PNG 后保留透明通道", async t => {
  const root = await resources(t);

  const jpeg = await source().withMetadata({
    orientation: 6
  }).jpeg().toBuffer();

  const path = await images.save(root, jpeg);

  assert.ok(isMarkdownImage(path));
  const meta = await sharp(await images.read(root, path)).metadata();

  assert.equal(meta.format, "png");
  assert.equal(meta.width, 4);
  assert.equal(meta.height, 8);
  assert.equal(meta.exif, undefined);
  assert.equal(meta.orientation, undefined);
  const webp = await source().webp().toBuffer();

  const second = await images.save(root, webp);

  const png = await images.read(root, second);

  const webpMeta = await sharp(png).metadata();

  const pixels = await sharp(png).raw().toBuffer();

  assert.equal(webpMeta.format, "png");
  assert.equal(pixels[3], 128);
});

test("非法格式、空字节、超长边、超限像素或字节均拒绝，不创建资源目录", async t => {
  const root = await resources(t);

  const svg = Buffer.from("<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"1\" height=\"1\"/>");

  const wide = await source(16_385, 1).png().toBuffer();

  const many = await source(4000, 4001).jpeg().toBuffer();

  await assert.rejects(images.save(root, []), /16 MB/);
  await assert.rejects(images.save(root, new Uint8Array()), /16 MB/);
  await assert.rejects(images.save(root, new Uint8Array(markdownImageLimit + 1)), /16 MB/);
  await assert.rejects(images.save(root, svg), /PNG/);
  await assert.rejects(images.save(root, wide), /16384/);
  await assert.rejects(images.save(root, many), /1600 万/);
  await assert.rejects(images.save(root, wide.subarray(0, 20)), /PNG/);
  await assert.rejects(fs.stat(root), {
    code: "ENOENT"
  });
});

test("拒绝路径穿越、绝对路径、错误大小写及损坏或被替换的本地 PNG", async t => {
  const root = await resources(t);

  for (const path of [
    null,
    [
      sample
    ],
    `../${sample}`,
    join(root, sample),
    `./${sample}`,
    `${sample}\n`,
    `${sample}?raw`,
    sample.toUpperCase(),
    "images/20261231.png",
    "imges/20261231.png",
    "images\\20261231235959.png",
    "images/../../settings.json"
  ]) {
    assert.equal(isMarkdownImage(path), false);
    // eslint-disable-next-line no-await-in-loop -- 每项都应在访问文件前失败。
    await assert.rejects(images.read(root, path), /路径无效/);
  }

  const path = await images.save(root, await source().png().toBuffer());

  const file = join(root, path);

  await fs.appendFile(file, "附加内容");
  await assert.rejects(images.read(root, path), /损坏/);
  await fs.truncate(file, 48);
  await assert.rejects(images.read(root, path), /损坏/);
  await fs.writeFile(file, await source().jpeg().toBuffer());
  await assert.rejects(images.read(root, path), /损坏/);
  await fs.truncate(file, markdownPng.maxBytes + 1);
  await assert.rejects(images.read(root, path), /损坏/);
});

test("资源目录、图片目录和文件本身均不跟随符号链接", {
  skip: process.platform === "win32"
}, async t => {
  const root = await resources(t);

  const outside = join(root, "..", "outside");

  const png = await source().png().toBuffer();

  await fs.mkdir(join(outside, "images"), {
    recursive: true
  });
  await fs.writeFile(join(outside, sample), png);
  await fs.symlink(outside, root);
  await assert.rejects(images.save(root, png), /图片目录/);
  await assert.rejects(images.read(root, sample), /损坏/);
  await fs.unlink(root);
  await fs.mkdir(root);
  await fs.symlink(join(outside, "images"), join(root, "images"));
  await assert.rejects(images.save(root, png), /图片目录/);
  await assert.rejects(images.read(root, sample), /损坏/);
  await fs.unlink(join(root, "images"));
  await fs.mkdir(join(root, "images"));
  await fs.symlink(join(outside, sample), join(root, sample));
  await assert.rejects(images.read(root, sample), /损坏/);
  assert.deepEqual(await fs.readFile(join(outside, sample)), png);
});
