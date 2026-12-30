/**
 * 验证前后台窗口与桌面浮层对截图采集时机的影响。
 */
import assert from "node:assert/strict";
import {
  getEventListeners
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import combineSignals from "@/platform/screens/combineSignals";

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
    visible: true,
    isFocused() { events.push("读取焦点"); return this.focused; },
    isMinimized() { return Boolean(this.minimized); },
    isDestroyed() { return false; },
    hide() { events.push("隐藏"); this.visible = false; },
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

const {
  default: readScreens
} = await import("@/platform/screens/readScreens");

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

  desktopCapturer.getSources = async ({
    types
  }) => {
    assert.deepEqual(types, [
      "screen"
    ]);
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

  options.main.visible = false;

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

test("多屏单独刷新和滚动续帧不能把唯一返回的其他屏幕当作目标屏", async t => {
  const {
    options, thumbnail
  } = fixture();

  t.mock.method(screen, "getAllDisplays", () => {
    return [
      screen.display,
      {
        ...screen.display,
        id: 2
      }
    ];
  });

  desktopCapturer.getSources = async () => {
    return [
      {
        display_id: "1",
        thumbnail
      }
    ];
  };

  await assert.rejects(readScreens(options.signal, 2, true), /无法获取显示器画面/u);
  await assert.rejects(readScreens(options.signal, 2), /无法获取显示器画面/u);
  const [
    matched
  ] = await readScreens(options.signal, 1);

  assert.equal(matched.display.id, 1);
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

for (const platform of [
  "win32",
  "darwin"
]) {
  for (const focused of [
    true,
    false
  ]) {
    test(`${platform} 主窗在${focused ? "前台" : "后台"}时普通截图直接取屏，不检查焦点或更改窗口`, async t => {
      t.mock.property(process, "platform", platform);
      const {
        options
      } = fixture();

      options.main.focused = focused;

      options.onHide = () => {
        assert.fail("普通截图不应登记主窗恢复操作");
      };

      await takeScreens(options);
      assert.deepEqual(events, [
        "取屏"
      ]);
      assert.equal(options.main.isVisible(), true);
      assert.equal(options.main.opacity, 0.9);
      assert.equal(getEventListeners(options.signal, "abort").length, 0);
    });
  }
}

test("最小化的主窗在普通和滚动截图时均保持原状", async () => {
  const {
    options
  } = fixture();

  options.main.minimized = true;
  await takeScreens(options);
  await takeScreens({
    ...options,
    hideMainWindow: true
  });
  await takeScreens({
    ...options,
    scroll: true
  });
  assert.deepEqual(events, [
    "取屏",
    "取屏",
    "取屏"
  ]);
});

test("Windows 开启隐藏后，托盘截图先登记恢复再收起主窗，菜单和主窗只等待一次", async t => {
  t.mock.property(process, "platform", "win32");
  const {
    options
  } = fixture();

  const [
    image
  ] = await takeScreens({
    ...options,
    hideMainWindow: true,
    tray: true,
    onHide: () => {
      events.push("登记恢复");
    }
  });

  assert.deepEqual(events, [
    "登记恢复",
    "隐藏",
    140,
    "取屏"
  ]);
  assert.equal(image.mime, "image/bmp");
});

test("Windows 滚动截图先隐藏主窗口，再等一帧，刷新率未知时使用 60 Hz", async t => {
  t.mock.property(process, "platform", "win32");
  const {
    options
  } = fixture();

  await takeScreens({
    ...options,
    scroll: true,
    onHide: () => {
      events.push("登记恢复");
    }
  });
  assert.deepEqual(events, [
    "登记恢复",
    "隐藏",
    9,
    "取屏"
  ]);
  const fallback = fixture(0);

  await takeScreens({
    ...fallback.options,
    scroll: true
  });
  assert.deepEqual(events, [
    "隐藏",
    17,
    "取屏"
  ]);
});

test("macOS 滚动截图在隐藏主窗前清除淡出残影，合成后还原原有不透明度", async t => {
  t.mock.property(process, "platform", "darwin");
  const {
    options
  } = fixture();

  await takeScreens({
    ...options,
    scroll: true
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

test("macOS 无原生模块时，普通截图失败也不改动后台主窗", async t => {
  t.mock.property(process, "platform", "darwin");
  const {
    options
  } = fixture();

  options.main.focused = false;

  desktopCapturer.getSources = async () => {
    assert.equal(options.main.opacity, 0.9);

    throw new Error("取屏失败");
  };

  await assert.rejects(takeScreens(options), /取屏失败/u);
  assert.equal(options.main.opacity, 0.9);
  assert.deepEqual(events, []);
  assert.equal(getEventListeners(options.signal, "abort").length, 0);
});

test("macOS 无原生模块且开启隐藏时，取屏失败立即恢复后台主窗的不透明度", async t => {
  t.mock.property(process, "platform", "darwin");
  const {
    options
  } = fixture();

  options.main.focused = false;

  desktopCapturer.getSources = async () => {
    assert.equal(options.main.opacity, 0);

    throw new Error("取屏失败");
  };

  await assert.rejects(takeScreens({
    ...options,
    hideMainWindow: true
  }), /取屏失败/u);
  assert.equal(options.main.opacity, 0.9);
  assert.ok(options.main.isVisible());
  assert.equal(getEventListeners(options.signal, "abort").length, 0);
});

test("macOS 隐藏主窗口时取消滚动截图仍恢复不透明度，且不取屏", async t => {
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
    scroll: true,
    signal: controller.signal
  }), {
    name: "AbortError"
  });
  assert.equal(options.main.opacity, 0.9);
  assert.ok(!events.includes("取屏"));
});

for (const scroll of [
  false,
  true
]) {
  test(`macOS ${scroll ? "滚动" : "后台"}截图等待合成时取消，立即恢复主窗且异步清理不会覆盖后续透明度`, async t => {
    t.mock.property(process, "platform", "darwin");
    const {
      options
    } = fixture();

    const controller = new AbortController();

    const pending = takeScreens({
      ...options,
      hideMainWindow: true,
      scroll,
      signal: controller.signal
    });

    assert.equal(options.main.opacity, 0);
    controller.abort();
    const restored = options.main.opacity;

    options.main.setOpacity(0.6);
    await assert.rejects(pending, {
      name: "AbortError"
    });
    assert.equal(restored, 0.9);
    assert.equal(options.main.opacity, 0.6);
    assert.ok(!events.includes("取屏"));
  });
}

test("Windows 后台截图收起桌面浮层后等待一帧，主窗口保持隐藏", async t => {
  t.mock.property(process, "platform", "win32");
  const {
    options
  } = fixture();

  options.main.visible = false;
  await takeScreens({
    ...options,
    overlayHidden: true
  });
  assert.deepEqual(events, [
    9,
    "取屏"
  ]);
});

for (const scroll of [
  false,
  true
]) {
  test(`macOS 收起桌宠后，${scroll ? "滚动截图" : "回退取屏"}等待两帧再读取桌面`, async t => {
    t.mock.property(process, "platform", "darwin");
    const {
      options
    } = fixture();

    options.main.visible = false;
    await takeScreens({
      ...options,
      scroll,
      overlayHidden: true
    });
    assert.deepEqual(events, [
      34,
      "取屏"
    ]);
  });
}

test("滚动截图隐藏主窗失败时停止取屏", async t => {
  t.mock.property(process, "platform", "win32");
  const {
    options
  } = fixture();

  options.main.hide = () => {
    events.push("隐藏");
  };

  await assert.rejects(takeScreens({
    ...options,
    scroll: true
  }), /主窗口未能隐藏/u);
  assert.deepEqual(events, [
    "隐藏",
    9
  ]);
});

test("从托盘发起普通截图只等待菜单收起，主窗保持可见", async () => {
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
