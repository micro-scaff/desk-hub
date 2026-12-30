import assert from "node:assert/strict";
import test from "node:test";

import {
  framePortrait,
  separatePortrait
} from "@/modules/id-photo/utils";
import {
  canvasBytes
} from "@/shared/utils/image";

// 用单行 RGBA 数据替代图片编解码，保留实际的蒙版处理、画布操作与格式选择。
function canvas(formats) {
  const surface = {
    getContext(type) {
      assert.equal(type, "2d");

      return surface;
    },
    getImageData() {
      return {
        data: new Uint8ClampedArray(surface.data)
      };
    },
    putImageData(image) {
      surface.data = new Uint8ClampedArray(image.data);
    },
    fillRect(x, y, width, height) {
      assert.equal(width, surface.width);
      assert.equal(height, surface.height);
      const pixel = Buffer.from(`${surface.fillStyle.slice(1)}ff`, "hex");

      surface.data = new Uint8ClampedArray(Buffer.alloc(width * height * 4, pixel));
    },
    drawImage(source) {
      assert.equal(source.width, surface.width);
      assert.equal(source.height, surface.height);

      if (!surface.data) {
        surface.putImageData(source);

        return;
      }

      // 这里的底图只有两种，即不透明的底色，或将被不透明灰度蒙版覆盖的照片。
      for (let offset = 0; offset < surface.data.length; offset += 4) {
        const alpha = source.data[offset + 3] / 255;

        for (let i = offset; i < offset + 3; i++) {
          surface.data[i] = source.data[i] * alpha + surface.data[i] * (1 - alpha);
        }

        surface.data[offset + 3] = 255;
      }
    },
    toBlob(done, type) {
      formats.push(type);
      done(new Blob([
        surface.data
      ]));
    }
  };

  return surface;
}

function setup(t, cutout) {
  const formats = [];

  const close = t.mock.fn();

  const globals = {
    window: {
      deskHub: {
        cutout
      }
    },
    document: {
      createElement(tag) {
        assert.equal(tag, "canvas");

        return canvas(formats);
      }
    },
    async createImageBitmap(blob) {
      return {
        data: new Uint8ClampedArray(await blob.arrayBuffer()),
        width: blob.size / 4,
        height: 1,
        close
      };
    }
  };

  Object.assign(globalThis, globals);
  t.after(() => {
    for (const name of Object.keys(globals)) {
      delete globalThis[name];
    }
  });

  return {
    formats,
    close
  };
}

function rgba(pixels) {
  return Buffer.from(pixels.replaceAll(" ", ""), "hex");
}

function picture(pixels) {
  return new Blob([
    rgba(pixels)
  ]);
}

test("蒙版不会恢复原图的透明区域，换底和导出保留原始人像", async t => {

  // 五个像素依次为纯前景、原图半透明边缘、透明背景、被去除的背景和蒙版半透明边缘。
  const source = picture("ff0000ff ff000080 ff000000 ff0000ff ff0000ff");

  const {
    formats, close
  } = setup(t, () => {
    return rgba("ffffffff c8c8c8ff ffffffff 000000ff 404040ff");
  });

  const portrait = await separatePortrait(source, new AbortController().signal);

  const pixels = rgba("ff0000ff ff000080 ff000000 ff000000 ff000040");

  assert.deepEqual(Buffer.from(portrait.data), pixels);
  assert.equal(close.mock.callCount(), 2);
  const settings = {
    size: "original",
    x: 0,
    y: 0,
    scale: 100,
    color: "#0000FF"
  };

  const png = await canvasBytes(framePortrait(portrait, settings), "png");

  const jpg = await canvasBytes(framePortrait(portrait, {
    ...settings,
    color: "#FFFFFF"
  }), "jpg");

  assert.deepEqual(Buffer.from(png), rgba("ff0000ff 80007fff 0000ffff 0000ffff 4000bfff"));
  assert.deepEqual(Buffer.from(jpg), rgba("ff0000ff ff7f7fff ffffffff ffffffff ffbfbfff"));
  assert.deepEqual(Buffer.from(portrait.data), pixels);
  assert.deepEqual(formats, [
    "image/png",
    "image/png",
    "image/jpeg"
  ]);
});

test("前景占比恰好为 0.5% 时允许导出，更低时明确报错并释放位图", async t => {
  const {
    close
  } = setup(t, bytes => {
    const mask = Buffer.alloc(bytes.length, Buffer.from("000000ff", "hex"));

    mask.fill(255, 0, 4);

    return mask;
  });

  const {
    signal
  } = new AbortController();

  const accepted = await separatePortrait(picture("ffffffff".repeat(200)), signal);

  assert.equal(accepted.width, 200);
  const rejected = picture("ffffffff".repeat(201));

  await assert.rejects(separatePortrait(rejected, signal), /没有识别到清晰的人像/);
  assert.equal(close.mock.callCount(), 4);
});

test("换图取消任务后，迟到的推理结果不会再次解码", async t => {
  const controller = new AbortController();

  const {
    close
  } = setup(t, () => {
    controller.abort();

    return Buffer.from("ffffffff", "hex");
  });

  await assert.rejects(separatePortrait(picture("ffffffff"), controller.signal), {
    name: "AbortError"
  });
  assert.equal(close.mock.callCount(), 1);
});
