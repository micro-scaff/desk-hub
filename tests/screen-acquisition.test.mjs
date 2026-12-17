/** 验证前后台窗口与桌面浮层对截图采集时机的影响。 */
import assert from "node:assert/strict";
import {
  getEventListeners
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import combineSignals from "@/modules/screenshot/main/combineSignals";

// 记录等待参数与取屏顺序，避免依赖测试机的刷新率、屏幕权限和计时精度。
const fake =
  `data:text/javascript,${
    encodeURIComponent(`
  export const screen = {
    getAllDisplays() { return [this.display]; },
    getDisplayMatching() { return this.display; }
  };
  export const desktopCapturer = {};
  export const main = {
    getBounds: () => ({x:0, y:0, width:2, height:1}),
    opacity: 0.9,
    getOpacity() { return this.opacity; },
    setOpacity(value) { events.push(["不透明度", value]); this.opacity = value; },
    isFocused: () => true,
    isDestroyed() { return false; },
    hide: () => { events.push("隐藏"); },
    isVisible() { return Boolean(this.visible); }
  };
  export const systemPreferences = {getMediaAccessStatus:()=> "granted"};
  export const events = [];
  export async function setTimeout(ms, _, {signal}) {
    events.push(ms);
    signal.throwIfAborted();
  }
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    const timer = id === "node:timers/promises" && context.parentURL?.endsWith("/takeScreens.ts");

    return timer || id === "electron" ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  default: takeScreens
} = await import("@/modules/screenshot/main/screens/takeScreens");

loader.deregister();
const {
  screen, desktopCapturer, events, main
} = await import(fake);

function fixture(displayFrequency = 120) {
  events.length = 0;
  screen.display = {
    id: 1,
    size: {
      width: 2,
      height: 1
    },
    scaleFactor: 2,
    displayFrequency
  };

  const thumbnail = {
    isEmpty: () => {
      return false;
    },
    toBitmap: () => {
      return Buffer.alloc(32);
    },
    toPNG: () => {
      return Buffer.from("png");
    }
  };

  desktopCapturer.getSources = async () => {
    events.push("取屏");

    return [
      {
        thumbnail
      }
    ];
  };

  const options = {
    main: {
      ...main
    },
    hide: false,
    scroll: false,
    tray: false,
    signal: new AbortController().signal
  };

  return {
    options,
    thumbnail
  };
}

test("主窗隐藏时快捷键同步发起取屏，普通截图跳过 PNG 编码", async () => {
  const {
    options, thumbnail
  } = fixture();

  thumbnail.toPNG = () => {
    return assert.fail("不应编码 PNG");
  };

  const pending = takeScreens(options);

  assert.deepEqual(events, [
    "取屏"
  ]);
  const [
    image
  ] = await pending;

  assert.equal(image.mime, "image/bmp");
  assert.equal(image.bytes.toString("ascii", 0, 2), "BM");
});

test("Electron 22 的连续取屏在每帧结束后解除取消监听", async t => {
  t.mock.property(globalThis, "AbortSignal", class extends AbortSignal {
    static any = undefined;
  });
  const {
    options
  } = fixture();

  await takeScreens(options);
  await takeScreens(options);
  assert.equal(getEventListeners(options.signal, "abort").length, 0);
});

test("Electron 22 合并取消与超时信号时保留首个原因，包括已经中止的信号", t => {
  t.mock.property(globalThis, "AbortSignal", class extends AbortSignal {
    static any = undefined;
  });
  const cancel = new AbortController();

  const deadline = new AbortController();

  const signal = combineSignals([
    cancel.signal,
    deadline.signal
  ]);

  const reason = new Error("滚动截图时间已到");

  deadline.abort(reason);
  assert.equal(signal.reason, reason);
  assert.equal(getEventListeners(cancel.signal, "abort").length, 0);
  const stopped = combineSignals([
    cancel.signal,
    deadline.signal
  ]);

  assert.equal(getEventListeners(cancel.signal, "abort").length, 0);
  cancel.abort();
  assert.equal(signal.reason, reason);
  assert.equal(stopped.reason, reason);
});

test("Windows 前台截图先隐藏主窗口，再等一帧，刷新率未知时使用 60 Hz", async t => {
  t.mock.property(process, "platform", "win32");
  const {
    options
  } = fixture();

  await takeScreens({
    ...options,
    hide: true
  });
  assert.deepEqual(events, [
    "隐藏",
    9,
    "取屏"
  ]);
  const fallback = fixture(0);

  await takeScreens({
    ...fallback.options,
    hide: true
  });
  assert.deepEqual(events, [
    "隐藏",
    17,
    "取屏"
  ]);
});

test("macOS 前台主窗在隐藏前清除淡出残影，合成后还原原有不透明度", async t => {
  t.mock.property(process, "platform", "darwin");
  const {
    options
  } = fixture();

  await takeScreens({
    ...options,
    hide: true
  });
  assert.deepEqual(events, [
    [
      "不透明度",
      0
    ],
    "隐藏",
    34,
    [
      "不透明度",
      0.9
    ],
    "取屏"
  ]);
});

test("macOS 无原生模块时，后台主窗取屏失败也原位恢复", async t => {
  t.mock.property(process, "platform", "darwin");
  const {
    options
  } = fixture();

  options.main.visible = true;

  options.main.isFocused = () => {
    return false;
  };

  desktopCapturer.getSources = async () => {
    assert.equal(options.main.opacity, 0);

    throw new Error("取屏失败");
  };

  await assert.rejects(takeScreens({
    ...options,
    hide: true
  }), /取屏失败/u);
  assert.equal(options.main.opacity, 0.9);
  assert.ok(!events.includes("隐藏"));
  assert.equal(getEventListeners(options.signal, "abort").length, 0);
});

test("macOS 隐藏主窗口时取消截图仍恢复不透明度，且不取屏", async t => {
  t.mock.property(process, "platform", "darwin");
  const {
    options
  } = fixture();

  const controller = new AbortController();

  options.main.hide = () => {
    assert.equal(options.main.opacity, 0);
    controller.abort();
  };

  await assert.rejects(takeScreens({
    ...options,
    hide: true,
    signal: controller.signal
  }), {
    name: "AbortError"
  });
  assert.equal(options.main.opacity, 0.9);
  assert.ok(!events.includes("取屏"));
});

test("后台截图收起桌面浮层后等待一帧，主窗口保持隐藏", async () => {
  const {
    options
  } = fixture();

  await takeScreens({
    ...options,
    overlayHidden: true
  });
  assert.deepEqual(events, [
    9,
    "取屏"
  ]);
});

test("主窗隐藏失败时停止取屏，托盘菜单保留收起时间", async t => {
  t.mock.property(process, "platform", "win32");
  const {
    options
  } = fixture();

  options.main.visible = true;
  await assert.rejects(takeScreens({
    ...options,
    hide: true
  }), /主窗口未能隐藏/u);
  assert.deepEqual(events, [
    "隐藏",
    9
  ]);
  await takeScreens({
    ...fixture().options,
    tray: true
  });
  assert.deepEqual(events, [
    140,
    "取屏"
  ]);
});

test("位图尺寸异常时回退到 PNG，滚动截图始终保留拼接所需的 PNG", async () => {
  const {
    options, thumbnail
  } = fixture();

  thumbnail.toBitmap = () => {
    return Buffer.alloc(0);
  };

  const [
    fallback
  ] = await takeScreens(options);

  assert.equal(fallback.mime, "image/png");

  thumbnail.toBitmap = () => {
    return Buffer.alloc(32);
  };

  const [
    scroll
  ] = await takeScreens({
    ...options,
    scroll: true
  });

  assert.equal(scroll.mime, "image/png");
  assert.deepEqual(scroll.bytes, fallback.bytes);
});
