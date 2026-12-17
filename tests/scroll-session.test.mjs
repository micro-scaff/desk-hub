import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import unaligned from "@/modules/screenshot/main/scroll/unaligned";

// 以脚本帧和单调时钟代替真实取屏、图像编码和等待，保留控制条的 IPC 生命周期。
const fake = `data:text/javascript,${encodeURIComponent(`
  import {EventEmitter} from "node:events";
  export const ipcMain = new EventEmitter();
  export const session = {};
  export const readScreens = (...args) => session.read(...args);
  export const setTimeout = (...args) => session.delay(...args);
  export default () => session.strip;
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    const capture = context.parentURL?.endsWith("/captureScroll.ts");

    const replace = id === "electron" || (capture && [
      "node:timers/promises",
      "../screens",
      "./createStrip"
    ].includes(id));

    return replace ? {
      url: fake,
      shortCircuit: true
    } : next(id, context);
  }
});

const {
  default: captureScroll
} = await import("@/modules/screenshot/main/scroll/captureScroll");

loader.deregister();
const {
  ipcMain, session
} = await import(fake);

async function simulate(t, steps, preferBitmap = true) {
  const starts = [];

  const added = [];

  const progress = [];

  let now = 0;

  const deadline = new AbortController();

  t.mock.method(performance, "now", () => {
    return now;
  });
  t.mock.method(AbortSignal, "timeout", ms => {
    assert.equal(ms, 180_000);

    return deadline.signal;
  });

  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 BrowserWindow.once 和 closed 事件。
  const controls = new EventEmitter();

  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 webContents 的 IPC 与加载事件。
  const sender = new EventEmitter();

  controls.webContents = sender;

  controls.isDestroyed = () => {
    return Boolean(controls.closed);
  };

  controls.destroy = () => {
    controls.closed = true;
    controls.emit("closed");
  };

  sender.send = (channel, message) => {
    assert.equal(channel, "scroll:progress");
    progress.push(message);
  };

  session.delay = async (ms, _value, {
    signal
  }) => {
    signal.throwIfAborted();
    now += ms;
  };

  session.read = async (signal, id, preview) => {
    signal.throwIfAborted();
    assert.equal(id, 7);
    assert.equal(preview, preferBitmap);
    assert.equal(starts.length, added.length, "上一帧拼好后才能开始下一次采样");
    const index = starts.length;

    const step = steps[index];

    assert.ok(step, "出现多余的采样请求");
    starts.push(now);
    now += step.elapsed ?? 20;

    if (step.expire) {
      deadline.abort();
    } else if (step.finish !== undefined) {
      ipcMain.emit("scroll:stop", {
        sender
      }, step.finish);
    }

    return [
      {
        bytes: Uint8Array.of(index)
      }
    ];
  };

  session.strip = {
    preferBitmap,
    add: async (frame, signal) => {
      added.push(frame[0]);
      signal.throwIfAborted();
      now += 10;

      return steps[frame[0]].message ?? "已截新内容";
    },
    finish: async () => {
      return Uint8Array.from(added.filter(index => {
        return steps[index].message !== unaligned;
      }));
    }
  };

  const bounds = {
    x: 0,
    y: 0,
    width: 1280,
    height: 800
  };

  const display = {
    id: 7,
    scaleFactor: 1,
    bounds,
    workArea: bounds
  };

  const result = await captureScroll({
    display,
    bytes: Uint8Array.of(255)
  }, bounds, () => {
    queueMicrotask(() => {
      ipcMain.emit("scroll:ready", {
        sender
      });
    });

    return controls;
  }, new AbortController().signal);

  assert.equal(ipcMain.listenerCount("scroll:stop"), 0);
  assert.equal(ipcMain.listenerCount("scroll:ready"), 0);
  assert.ok(controls.isDestroyed());

  return {
    starts,
    added,
    progress,
    result
  };
}

test("控制条就绪即取帧，扣除取屏与拼接耗时，慢帧不积压，完成后补读一帧", async t => {
  const {
    starts, result
  } = await simulate(t, [
    {},
    {
      elapsed: 130,
      finish: true
    },
    {}
  ]);

  assert.deepEqual(starts, [
    0,
    100,
    240
  ]);
  assert.deepEqual(result, Uint8Array.of(0, 1, 2));
});

test("末屏无法对齐时保留提示，回到已截范围后恢复进度，重新拼接后才能正常完成", async t => {
  const {
    progress, result
  } = await simulate(t, [
    {
      finish: true
    },
    {
      message: unaligned,
      finish: true
    },
    {
      message: unaligned
    },
    {
      message: "已截区域"
    },
    {},
    {
      finish: true
    },
    {}
  ]);

  assert.deepEqual(progress, [
    "正在检查最后一屏…",
    "末屏未对齐，再点完成只保留已截部分",
    "末屏未对齐，再点完成只保留已截部分",
    "已截区域",
    "已截新内容",
    "正在检查最后一屏…"
  ]);
  assert.ok(result);
});

test("末屏持续无法对齐时可再次点完成确认已截取的部分", async t => {
  const {
    progress, result
  } = await simulate(t, [
    {
      finish: true
    },
    {
      message: unaligned
    },
    {
      message: unaligned,
      finish: true
    },
    {
      message: unaligned
    }
  ], false);

  assert.match(progress[1], /末屏未对齐/u);
  assert.deepEqual(result, Uint8Array.of(0));
});

test("检查末屏时取消不提交迟到帧，也不交付图像", async t => {
  const {
    added, result
  } = await simulate(t, [
    {
      finish: true
    },
    {
      finish: false
    }
  ]);

  assert.deepEqual(added, [
    0
  ]);
  assert.equal(result, undefined);
});

test("采样过程中超时仅交付已经拼好的部分", async t => {
  const {
    added, result
  } = await simulate(t, [
    {},
    {
      expire: true
    }
  ]);

  assert.deepEqual(added, [
    0
  ]);
  assert.deepEqual(result, Uint8Array.of(0));
});
