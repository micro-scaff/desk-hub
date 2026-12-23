import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";
import {
  mkdtemp,
  readFile,
  rm,
  readdir
} from "node:fs/promises";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";

import createImages from "@/modules/pets/image/main";

/**
 * 提供独立资源根，结束后仅清理本用例的临时目录。
 * @param t 用例上下文。
 * @returns 测试资源目录及管理器。
 */
async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), "pet-images-"));

  t.after(() => {
    return rm(root, {
      recursive: true,
      force: true
    });
  });

  return {
    root,
    images: createImages(() => {
      return root;
    })
  };
}

test("导入透明图片并取消不落盘，确认后独立于源文件与预览缓存", async t => {
  const {
    root, images
  } = await fixture(t);

  const file = await readFile("src/modules/pets/assets/图片/cat.png");

  const first = await images.stage(file);

  images.clear(first);
  await assert.rejects(images.read(first, false));
  assert.deepEqual(await readdir(root), []);
  const id = await images.stage(file);

  const frame = await images.read(id, true);

  const meta = await sharp(frame).metadata();

  assert.ok(meta.hasAlpha && meta.width <= 640 && meta.height <= 640);
  await images.commit({
    preset: "custom",
    slots: {
      idle: {
        id,
        scale: 1,
        x: 0,
        y: 0,
        circle: false
      }
    }
  });
  images.clear();
  assert.deepEqual(await images.read(id, false), frame);
  assert.deepEqual(await readFile(join(root, "image", id, "original.png")), file);
});

test("动画保留多帧与原始延时，减少动态时只取首帧", async t => {
  const {
    images
  } = await fixture(t);

  const gif = await sharp(Buffer.from([
    255,
    0,
    0,
    0,
    255,
    0
  ]), {
    raw: {
      width: 1,
      height: 2,
      channels: 3,
      pageHeight: 1
    }
  }).
      gif({
        delay: [
          100,
          200
        ]
      }).toBuffer();

  const id = await images.stage(gif);

  const motion = await sharp(await images.read(id, false)).metadata();

  const poster = await sharp(await images.read(id, true)).metadata();

  assert.equal(motion.pages, 2);
  assert.deepEqual(motion.delay, [
    100,
    200
  ]);
  assert.equal(poster.pages ?? 1, 1);
});

test("拒绝越界路径、损坏文件、超大图片和非法缩放", async t => {
  const {
    images
  } = await fixture(t);

  await assert.rejects(images.read("../data", true), /标识/u);
  await assert.rejects(images.stage(Uint8Array.of(1, 2, 3)));
  await assert.rejects(images.stage(new Uint8Array(13 * 1024 ** 2)), /12 MB/u);
  const large = await sharp({
    create: {
      width: 4100,
      height: 5,
      channels: 3,
      background: "red"
    }
  }).png().toBuffer();

  await assert.rejects(images.stage(large), /4096/u);
  await assert.rejects(images.commit({
    preset: "custom",
    slots: {
      idle: {
        id: "a".repeat(32),
        scale: Infinity,
        x: 0,
        y: 0,
        circle: false
      }
    }
  }), /配置/u);
});
