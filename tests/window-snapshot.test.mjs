/**
 * 所有窗口和图像均为合成数据，不调用系统桌面枚举接口。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const fake = `data:text/javascript,${encodeURIComponent(`
  export const screen = {};
  export const binding = {};
  export default function readWindowBounds(signal) { return binding.read(signal); }
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    if (context.parentURL?.endsWith("/screens/windowSnapshot.ts") && (id === "./readWindowBounds" || id === "electron")) {
      return {
        url: fake,
        shortCircuit: true
      };
    }

    return next(id, context);
  }
});

const {
  default: snapshot
} = await import("@/platform/screens/windowSnapshot");

loader.deregister();
const {
  binding, screen
} = await import(fake);

function frame(bounds, width, height, mime = "image/png") {
  const bytes = Buffer.alloc(26);

  if (mime === "image/bmp") {
    bytes.writeInt32LE(width, 18);
    bytes.writeInt32LE(-height, 22);
  } else {
    bytes.writeUInt32BE(width, 16);
    bytes.writeUInt32BE(height, 20);
  }

  return {
    display: {
      bounds
    },
    bytes,
    mime
  };
}

function records(...values) {
  const buffer = Buffer.alloc(values.length * 8);

  for (const [
    index,
    value
  ] of values.entries()) {
    buffer.writeDoubleLE(value, index * 8);
  }

  return buffer;
}

test("macOS 多屏只枚举一次，排除指定窗口并保留前后顺序，按实际图片像素裁剪", async t => {
  t.mock.property(process, "platform", "darwin");
  binding.read = t.mock.fn(async () => {
    return records(11, -100, 0, 100, 80, 12, -18.5, 10, 20, 30, 13, -80, 5, -52, 18, 14, -100, 10, 20, 30, 15, 0, 0, 101, 80);
  });
  const signal = new AbortController();

  const project = await snapshot([
    {
      getMediaSourceId: () => {
        return "window:11:1";
      }
    }
  ], signal.signal);

  assert.deepEqual(project(frame({
    x: -100,
    y: 0,
    width: 100,
    height: 80
  }, 200, 160, "image/bmp")), [
    {
      x: 163,
      y: 20,
      width: 37,
      height: 40
    },
    {
      x: 40,
      y: 10,
      width: 56,
      height: 26
    },
    {
      x: 0,
      y: 20,
      width: 200,
      height: 40
    }
  ]);
  const right = frame({
    x: 0,
    y: 0,
    width: 100,
    height: 80
  }, 151, 120);

  assert.deepEqual(project(right), [
    {
      x: 0,
      y: 15,
      width: 30,
      height: 30
    },
    {
      x: 0,
      y: 0,
      width: 151,
      height: 120
    }
  ]);
  assert.equal(binding.read.mock.callCount(), 1);
  signal.abort();
  assert.deepEqual(project(right), []);
});

test("Windows 按所在显示器将 DIP 范围还原到物理坐标并使用无符号原生窗口编号", async t => {
  t.mock.property(process, "platform", "win32");
  const bounds = {
    x: -640,
    y: -40,
    width: 640,
    height: 400
  };

  const handle = Buffer.alloc(8);

  handle.writeUInt32LE(0xFF_FF_FF_02);

  binding.read = async () => {
    return records(0xFF_FF_FF_02, -800, -50, 0, 450, 2, -850, -60, -125, 160, 3, -700, 0, -200, 30, 4, -100, 100, -100, 200, 5, -200, 100, Infinity, 300);
  };

  screen.dipToScreenRect = t.mock.fn(() => {
    return {
      x: -800,
      y: -50,
      width: 800,
      height: 500
    };
  });
  const project = await snapshot([
    {
      getNativeWindowHandle: () => {
        return handle;
      }
    }
  ], new AbortController().signal);

  const image = frame(bounds, 800, 500);

  assert.deepEqual(project(image), [
    {
      x: 0,
      y: 0,
      width: 675,
      height: 210
    },
    {
      x: 100,
      y: 50,
      width: 500,
      height: 30
    }
  ]);
  assert.deepEqual(screen.dipToScreenRect.mock.calls[0].arguments, [
    null,
    bounds
  ]);

  screen.dipToScreenRect = () => {
    throw new Error("显示器已断开");
  };

  assert.deepEqual(project(image), []);
});

test("已取消、取窗失败以及损坏的传输记录均不能产生选区", async t => {
  t.mock.property(process, "platform", "darwin");
  const image = frame({
    x: 0,
    y: 0,
    width: 80,
    height: 60
  }, 80, 60);

  const cancel = new AbortController();

  binding.read = t.mock.fn(() => {
    throw new Error("系统拒绝");
  });
  cancel.abort();
  assert.deepEqual((await snapshot([], cancel.signal))(image), []);
  assert.equal(binding.read.mock.callCount(), 0);
  assert.deepEqual((await snapshot([], new AbortController().signal))(image), []);

  binding.read = () => {
    return records(9, 0, 0, 30, 30, 10);
  };

  assert.deepEqual((await snapshot([], new AbortController().signal))(image), []);
});

test("取窗接口无响应时超时退出，迟到结果不会交给下一轮", async t => {
  t.mock.property(process, "platform", "darwin");
  const image = frame({
    x: 0,
    y: 0,
    width: 80,
    height: 60
  }, 80, 60);

  const late = Promise.withResolvers();

  binding.read = t.mock.fn(() => {
    return late.promise;
  });
  const project = await snapshot([], new AbortController().signal);

  assert.ok(binding.read.mock.calls[0].arguments[0].aborted);
  late.resolve(records(1, 1, 1, 10, 10));
  assert.deepEqual(project(image), []);

  binding.read = () => {
    return records(2, 0, 0, 30, 30);
  };

  assert.deepEqual((await snapshot([], new AbortController().signal))(image), [
    {
      x: 0,
      y: 0,
      width: 30,
      height: 30
    }
  ]);
});
