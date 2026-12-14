import assert from "node:assert/strict";
import test from "node:test";

import overlayBitmap from "@/modules/screenshot/main/screens/overlayBitmap";

function encode(width, height, scaleFactor, pixels) {
  let requested;

  const bytes = overlayBitmap({
    toBitmap(options) {
      requested = options.scaleFactor;

      return pixels;
    }
  }, {
    size: {
      width,
      height
    },
    scaleFactor
  });

  assert.equal(requested, scaleFactor);

  return bytes && Buffer.from(bytes);
}

test("Retina 蒙层沿用原像素尺寸、BGRA 通道和从上到下的行序", () => {

  // 首行红、绿，次行蓝、白。用不同颜色覆盖行序和红蓝通道互换问题。
  const pixels = Buffer.from("0000ffff00ff00ffff0000ffffffffff", "hex");

  const bmp = encode(1, 1, 2, pixels);

  assert.equal(bmp.toString("ascii", 0, 2), "BM");
  assert.equal(bmp.readUInt32LE(2), 70);
  assert.equal(bmp.readUInt32LE(10), 54);
  assert.equal(bmp.readUInt32LE(14), 40);
  assert.equal(bmp.readInt32LE(18), 2);
  assert.equal(bmp.readInt32LE(22), -2);
  assert.equal(bmp.readUInt16LE(26), 1);
  assert.equal(bmp.readUInt16LE(28), 32);
  assert.equal(bmp.readUInt32LE(30), 0);
  assert.equal(bmp.readUInt32LE(34), 16);
  assert.deepEqual(bmp.subarray(54), pixels);
});

test("Windows 分数缩放允许一像素取整误差，以位图实际字节数校正行宽", () => {
  for (const [
    scale,
    width,
    height
  ] of [
      [
        1.25,
        125,
        75
      ],
      [
        1.25,
        126,
        75
      ],
      [
        1.5,
        150,
        89
      ],
      [
        1.5,
        149,
        91
      ]
    ]) {
    const bmp = encode(100, 60, scale, Buffer.alloc(width * height * 4));

    assert.equal(bmp.readInt32LE(18), width);
    assert.equal(bmp.readInt32LE(22), -height);
  }
});

test("无法判断行宽、尺寸异常或位图截断时交由 PNG 路径处理", () => {

  // 6 个像素既可能为 2×3 又可能为 3×2，禁止猜测行宽。
  assert.equal(encode(3, 3, 1, Buffer.alloc(24)), undefined);
  assert.equal(encode(20, 12, 1, Buffer.alloc(16)), undefined);
  assert.equal(encode(2, 2, 1, Buffer.alloc(15)), undefined);
  assert.equal(encode(2, 2, 1, Buffer.alloc(0)), undefined);
  assert.equal(encode(2, 2, 1, Buffer.alloc(12)), undefined);
});

test("超大屏幕在复制位图前回退，系统转换失败不会阻塞备用路径", () => {
  let calls = 0;

  const thumbnail = {
    toBitmap() {
      calls++;

      throw new Error("系统无法读取位图");
    }
  };

  for (const width of [
    0,
    16_385,
    8192,
    NaN
  ]) {
    assert.equal(overlayBitmap(thumbnail, {
      scaleFactor: 1,
      size: {
        width,
        height: 5000
      }
    }), undefined);
  }

  assert.equal(calls, 0);
  assert.equal(overlayBitmap(thumbnail, {
    scaleFactor: 1,
    size: {
      width: 100,
      height: 100
    }
  }), undefined);
  assert.equal(calls, 1);
});
