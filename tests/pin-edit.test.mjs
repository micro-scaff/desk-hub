import sharp from "sharp";

import assert from "node:assert/strict";
import test from "node:test";

import pinTransform from "@/modules/screenshot/main/pin/pinTransform";
import parsePinColor from "@/modules/screenshot/utils/pin/parsePinColor";
import downloadPin from "@/modules/screenshot/main/pin/downloadPin";

const size = {
  width: 2,
  height: 1
};

const pixels = Uint8Array.of(22, 89, 255, 60, 255, 0, 0, 120);

const bytes = await sharp(pixels, {
  raw: {
    ...size,
    channels: 4
  }
}).
    png().
    toBuffer();

const source = {
  size,
  bytes,
  gray: false,
  invert: false
};

async function raw(png) {
  const output = await sharp(png).ensureAlpha().raw().toBuffer();

  return new Uint8Array(output);
}

test("左右旋转和镜像保留透明度，四次旋转还原原图", async () => {
  const {
    base
  } = await pinTransform(source, {
    kind: "left"
  });

  assert.deepEqual(base.size, {
    width: 1,
    height: 2
  });
  const turn = await pinTransform(base, {
    kind: "right"
  });

  assert.deepEqual(await raw(turn.png), pixels);
  const double = await pinTransform(base, {
    kind: "left"
  });

  const triple = await pinTransform(double.base, {
    kind: "left"
  });

  const full = await pinTransform(triple.base, {
    kind: "left"
  });

  assert.deepEqual(await raw(full.png), pixels);
  const mirror = await pinTransform(source, {
    kind: "horizontal"
  });

  assert.deepEqual(await raw(mirror.png), Uint8Array.of(255, 0, 0, 120, 22, 89, 255, 60));
  const vertical = await pinTransform(base, {
    kind: "vertical"
  });

  assert.deepEqual(await raw(vertical.png), pixels);
});

test("灰度、反色和裁剪可叠加，滤镜开关不改底图，拒绝越界裁剪", async () => {
  const result = await pinTransform(source, {
    kind: "invert"
  });

  assert.deepEqual(await raw(result.png), Uint8Array.of(233, 166, 0, 60, 0, 255, 255, 120));
  const gray = await pinTransform(result.base, {
    kind: "gray"
  });

  const values = await raw(gray.png);

  assert.equal(values[0], values[1]);
  assert.equal(values[0], values[2]);
  assert.equal(values[3], 60);
  const region = {
    x: 1,
    y: 0,
    width: 1,
    height: 1
  };

  const cropped = await pinTransform(gray.base, {
    kind: "crop",
    rect: region
  });

  assert.deepEqual(await raw(cropped.png), values.slice(4));
  const color = await pinTransform(cropped.base, {
    kind: "gray"
  });

  const restored = await pinTransform(color.base, {
    kind: "invert"
  });

  assert.deepEqual(await raw(restored.png), pixels.slice(4));
  assert.deepEqual(await raw(bytes), pixels);
  await assert.rejects(pinTransform(source, {
    kind: "crop",
    rect: {
      ...region,
      x: 2
    }
  }), /超出/);
  await assert.rejects(pinTransform(source, {
    kind: "crop",
    rect: {
      ...region,
      x: 0.25
    }
  }), /超出/);
});

test("贴图标注只接收同尺寸且可解码的 PNG，保留标注颜色、透明度并避免重复应用滤镜", async () => {
  const base = {
    ...source,
    gray: true,
    invert: true
  };

  const submit = png => {
    return pinTransform(base, {
      kind: "annotate",
      revision: 1,
      png
    });
  };

  const result = await submit(bytes);

  assert.deepEqual(await raw(result.png), pixels);
  assert.equal(result.base.gray, false);
  assert.equal(result.base.invert, false);
  assert.ok(base.gray && base.invert);

  const rotated = await sharp(bytes).rotate(90).png().toBuffer();

  await assert.rejects(submit(rotated), /尺寸/);
  await assert.rejects(submit(await sharp(bytes).jpeg().toBuffer()), /格式/);
  await assert.rejects(submit(bytes.subarray(0, 33)), /无法读取/);
  await assert.rejects(submit(new Uint8Array()), /为空/);
  const oversized = Buffer.from(bytes);

  oversized.writeUInt32BE(16_385, 16);
  await assert.rejects(submit(oversized), /过大/);
});

test("颜色卡片解析短色值、透明度与 RGB，拒绝普通文字和越界分量", () => {
  assert.equal(parsePinColor(" #09f "), "#0099ffff");
  assert.equal(parsePinColor("#ABCD"), "#aabbccdd");
  assert.equal(parsePinColor("#0055FF00"), "#0055ff00");
  assert.equal(parsePinColor("rgba(12, 255, 0, .5)"), "#0cff0080");
  assert.equal(parsePinColor("rgb(0,255,255)"), "#00ffffff");
  assert.equal(parsePinColor("rgb(256,12,44)"), undefined);
  assert.equal(parsePinColor("abc"), undefined);
});

test("网页贴图拦截非 HTTPS、本地和保留地址，不发起下载", async () => {
  await assert.rejects(downloadPin(new URL("file:///tmp/foo.png")), /HTTPS/);
  await assert.rejects(downloadPin(new URL("https://127.0.0.1/a.png")), /内网/);
  await assert.rejects(downloadPin(new URL("https://169.254.169.254/a.png")), /内网/);
  await assert.rejects(downloadPin(new URL("https://10.0.0.2/a.png")), /内网/);
  await assert.rejects(downloadPin(new URL("https://192.168.1.2/a.png")), /内网/);
});
