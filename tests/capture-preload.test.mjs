/**
 * 验证首帧和刷新时的图像格式、资源交接与自动选窗数据。
 */
import assert from "node:assert/strict";
import {
  resolveObjectURL
} from "node:buffer";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import overlayBitmap from "@/platform/screens/overlayBitmap";

// 模拟主进程返回的图像，验证预加载脚本不会将整屏像素数组传给页面。
const fake = "data:text/javascript,export const ipcRenderer = {};";

const loader = registerHooks({
  resolve(id, context, next) {
    return id === "electron" ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  capture
} = await import("@/modules/screenshot/preload");

loader.deregister();
const {
  ipcRenderer
} = await import(fake);

function fixture(t) {
  const putImageData = t.mock.fn();

  const canvas = {
    getContext: () => {
      return {
        putImageData
      };
    }
  };

  Object.defineProperties(globalThis, {
    document: {
      configurable: true,
      value: {
        createElement: () => {
          return canvas;
        }
      }
    },
    ImageData: {
      configurable: true,
      value: class {
        constructor(data, width, height) {
          this.data = data;
          this.width = width;
          this.height = height;
        }
      }
    }
  });
  t.after(() => {
    delete globalThis.document;
    delete globalThis.ImageData;
  });

  // 单列两行，使用非对齐的字节起点并混用 0 和非零的保留通道。
  const bytes = Buffer.alloc(63).subarray(1);

  bytes.write("01234500789abc80", 54, "hex");
  overlayBitmap(bytes, {
    size: {
      width: 1,
      height: 2
    },
    scaleFactor: 1
  });
  const payload = {
    bytes,
    mime: "image/bmp",
    canExtract: true,
    scrolling: false
  };

  ipcRenderer.invoke = async () => {
    return payload;
  };

  return {
    canvas,
    putImageData,
    payload
  };
}

test("普通截图首帧将 BGRA 直接绘入画布，保留行序且每个像素都不透明", async t => {
  const {
    canvas, putImageData
  } = fixture(t);

  const create = t.mock.method(URL, "createObjectURL");

  const frame = await capture.frame();

  assert.equal(frame.source, "");
  assert.equal(frame.decoded, canvas);
  assert.equal(frame.canExtract, true);
  assert.equal(frame.bytes, undefined);
  assert.equal(create.mock.callCount(), 0);
  assert.equal(canvas.width, 1);
  assert.equal(canvas.height, 2);
  const [
    image,
    x,
    y
  ] = putImageData.mock.calls[0].arguments;

  assert.equal(x, 0);
  assert.equal(y, 0);
  assert.ok(image.data instanceof Uint8ClampedArray);
  assert.equal(Buffer.from(image.data).toString("hex"), "452301ffbc9a78ff");
});

test("滚动截图、F5 和不符合格式的位图跳过画布转换", async t => {
  const {
    putImageData, payload
  } = fixture(t);

  const refresh = await capture.refreshFrame();

  URL.revokeObjectURL(refresh.source);
  payload.scrolling = true;
  const scroll = await capture.frame();

  URL.revokeObjectURL(scroll.source);
  payload.scrolling = false;
  payload.bytes.writeInt32LE(2, 22);
  const flipped = await capture.frame();

  URL.revokeObjectURL(flipped.source);
  assert.equal(putImageData.mock.callCount(), 0);
});

test("画布写入失败时回退使用未改动的原始位图", async t => {
  const {
    putImageData, payload
  } = fixture(t);

  const original = Buffer.from(payload.bytes);

  putImageData.mock.mockImplementation(() => {
    throw new Error("写入失败");
  });
  const frame = await capture.frame();

  t.after(() => {
    URL.revokeObjectURL(frame.source);
  });
  assert.equal(putImageData.mock.callCount(), 1);
  assert.deepEqual(Buffer.from(await resolveObjectURL(frame.source).arrayBuffer()), original);
});

test("回退和刷新只传递图片地址和元数据，保留原图字节及选区信息", async t => {
  const initial = {
    x: 3,
    y: 7,
    width: 200,
    height: 100
  };

  const bytes = Buffer.from("xBMy").subarray(1, 3);

  ipcRenderer.invoke = async channel => {
    if (channel === "capture:frame") {
      return {
        bytes,
        mime: "image/bmp",
        initial,
        scrolling: false,
        canExtract: true
      };
    }

    assert.equal(channel, "capture:refresh");

    return {
      bytes: Buffer.from("PNG"),
      mime: "image/png"
    };
  };

  const frame = await capture.frame();

  t.after(() => {
    URL.revokeObjectURL(frame.source);
  });
  assert.deepEqual(frame, {
    source: frame.source,
    initial,
    scrolling: false,
    canExtract: true
  });
  const next = await capture.refreshFrame();

  t.after(() => {
    URL.revokeObjectURL(next.source);
  });
  const image = resolveObjectURL(next.source);

  assert.equal(image.type, "image/png");
  assert.equal(await image.text(), "PNG");
  const first = resolveObjectURL(frame.source);

  assert.equal(first.type, "image/bmp");
  assert.equal(await first.text(), "BM");
});

test("窗口关闭或刷新失败时不创建图片地址", async t => {
  const create = t.mock.method(URL, "createObjectURL");

  ipcRenderer.invoke = async channel => {
    if (channel === "capture:refresh") {
      throw new Error("刷新失败");
    }
  };

  assert.equal(await capture.frame(), undefined);
  await assert.rejects(capture.refreshFrame(), /刷新失败/u);
  assert.equal(create.mock.callCount(), 0);
});

test("窗口快照与首帧和刷新后的图片同步分发，刷新不会复用旧的边界", async t => {
  const {
    payload
  } = fixture(t);

  payload.windows = [
    {
      x: 0,
      y: 0,
      width: 1,
      height: 2
    }
  ];
  payload.cursor = {
    x: 0,
    y: 1
  };
  const first = await capture.frame();

  assert.deepEqual(first.cursor, payload.cursor);
  assert.deepEqual(first.windows, payload.windows);
  payload.windows = [];
  payload.cursor = undefined;
  const next = await capture.refreshFrame();

  URL.revokeObjectURL(next.source);
  assert.deepEqual(next.windows, []);
  assert.equal(next.cursor, undefined);
  assert.equal(next.bytes, undefined);
});
