/**
 * 用带偏移量的合成像素验证截图位图的缓冲区隔离和异常回退。
 */
import assert from "node:assert/strict";
import test from "node:test";

import overlayBitmap from "@/platform/screens/overlayBitmap";

const display = {
  scaleFactor: 1.25,
  size: {
    width: 100,
    height: 60
  }
};

/**
 * 模拟 Windows 分数缩放时比申报尺寸多一列的系统位图。
 * @returns 前后均有无关字节的 BGRA 子数组。
 */
function createPixels() {
  const storage = Buffer.alloc(126 * 75 * 4 + 2, 0x7F);

  return storage.subarray(1, -1).fill(0xA5);
}

test("浮层位图只包含已初始化的 BMP 文件头和当前屏幕的完整像素", () => {
  const pixels = createPixels();

  const bmp = overlayBitmap({
    toBitmap: () => {
      return pixels;
    }
  }, display);

  assert.equal(bmp.byteLength, 54 + pixels.byteLength);
  assert.equal(bmp.buffer.byteLength, bmp.byteLength);
  assert.equal(bmp.readInt32LE(18), 126);
  assert.equal(bmp.readInt32LE(22), -75);
  assert.equal(bmp.readUInt32LE(6), 0);
  assert.equal(bmp.readUInt32LE(30), 0);
  assert.deepEqual(bmp.subarray(38, 54), Buffer.alloc(16));
  assert.deepEqual(bmp.subarray(54), pixels);
  pixels.fill(0);
  assert.equal(bmp[54], 0xA5);
  assert.equal(bmp.at(-1), 0xA5);
});

test("像素没有完整复制时放弃位图，让取屏流程回退到 PNG", t => {
  const pixels = createPixels();

  t.mock.method(pixels, "copy", () => {
    return pixels.byteLength - 1;
  });
  assert.equal(overlayBitmap({
    toBitmap: () => {
      return pixels;
    }
  }, display), undefined);
});
