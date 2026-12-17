/** 只使用合成 BGRA 像素，原生与 Electron 两条取屏路径都不接触测试机桌面。 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const fake =
  `data:text/javascript,${
    encodeURIComponent(`
  export const events = [];
  export const screen = {
    getAllDisplays: () => [
      {id: 21, size: {width: 2, height: 1}, scaleFactor: 2},
      {id: 22, size: {width: 3, height: 2}, scaleFactor: 1}
    ],
    getDisplayMatching: () => ({displayFrequency: 120})
  };
  export const systemPreferences = {getMediaAccessStatus: () => "granted"};
  export const desktopCapturer = {
    async getSources() {
      events.push("Electron");
      return [32, 24].map((bytes, i) => ({
        display_id: String(21+i),
        thumbnail: {
          isEmpty: () => false,
          toBitmap: () => Buffer.alloc(bytes, 99),
          toPNG: () => Buffer.from("png")
        }
      }));
    }
  };
  export const binding = {};
  export default function loadMacCapture() { return binding; }
  export async function setTimeout(ms, _, {signal} = {}) {
    events.push(ms);
    signal?.throwIfAborted();
  }
  export function makeWindow(id, visible = true) {
    return {
      id, visible, opacity: 0.9,
      getMediaSourceId: () => "window:" + (1000 + id) + ":7",
      getBounds: () => ({}),
      getOpacity() { return this.opacity; },
      setOpacity(value) { events.push("opacity " + id + "=" + value); this.opacity = value; },
      isDestroyed: () => false,
      isMinimized: () => false,
      isFocused: () => true,
      isVisible() { return this.visible; },
      hide() { events.push("hide " + id); this.visible = false; },
      showInactive() { events.push("show " + id); this.visible = true; },
      focus() { events.push("focus " + id); }
    };
  }
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {

    // 只替换窗口动画等待，保留 readScreens 的超时和取消逻辑。
    const timer = id === "node:timers/promises" && (/\/(?:takeScreens|refreshOverlay|showOverlays)\.ts$/u).test(context.parentURL);

    return timer || id === "electron" || id === "./loadMacCapture" ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  default: takeScreens
} = await import("@/modules/screenshot/main/screens/takeScreens");

const {
  default: refreshOverlay
} = await import("@/modules/screenshot/main/screens/refreshOverlay");

loader.deregister();
const {
  events, binding, makeWindow
} = await import(fake);

function fixture(t) {
  t.mock.property(process, "platform", "darwin");
  events.length = 0;
  binding.capture = t.mock.fn(async (_excluded, targets) => {
    return targets.map(({
      id, width, height
    }) => {
      return Buffer.alloc(width * height * 4, id);
    });
  });

  const controller = new AbortController();

  const options = {
    main: makeWindow(1),
    hide: true,
    onHide: t.mock.fn(),
    tray: false,
    scroll: false,
    signal: controller.signal
  };

  return {
    options,
    controller
  };
}

const retina = {
  id: 21,
  width: 4,
  height: 2
};

test("可见主窗按系统窗口编号排除，不隐藏、不改透明度、不等动画，Retina 按物理像素取屏", async t => {
  const {
    options
  } = fixture(t);

  const [
    first,
    second
  ] = await takeScreens(options);

  assert.equal(binding.capture.mock.callCount(), 1);
  assert.deepEqual(binding.capture.mock.calls[0].arguments, [
    [
      1001
    ],
    [
      retina,
      {
        id: 22,
        width: 3,
        height: 2
      }
    ]
  ]);
  assert.deepEqual(events, []);
  assert.equal(options.onHide.mock.callCount(), 0);
  assert.equal(first.mime, "image/bmp");
  assert.equal(first.bytes.readInt32LE(18), 4);
  assert.equal(first.bytes.readInt32LE(22), -2);
  assert.deepEqual(first.bytes.subarray(54), Buffer.alloc(32, 21));
  assert.deepEqual(second.bytes.subarray(54), Buffer.alloc(24, 22));
});

for (const [
  reason,
  result
] of [
    [
      "少一屏",
      [
        Buffer.alloc(32)
      ]
    ],
    [
      "第二屏字节数错误",
      [
        Buffer.alloc(32),
        Buffer.alloc(12)
      ]
    ]
  ]) {
  test(`原生取屏${reason}时隐藏主窗，整批回退到 Electron`, async t => {
    const {
      options
    } = fixture(t);

    binding.capture.mock.mockImplementation(async () => {
      return result;
    });
    const [
      first,
      second
    ] = await takeScreens(options);

    assert.equal(binding.capture.mock.callCount(), 1);
    assert.equal(options.onHide.mock.callCount(), 1);
    assert.deepEqual(events, [
      "opacity 1=0",
      "hide 1",
      34,
      "opacity 1=0.9",
      "Electron",
      "Electron"
    ]);
    assert.deepEqual(first.bytes.subarray(54), Buffer.alloc(32, 99));
    assert.deepEqual(second.bytes.subarray(54), Buffer.alloc(24, 99));
  });
}

test("后台主窗回退到 Electron 时保持层级，整轮截图结束后原位恢复透明度", async t => {
  const {
    options, controller
  } = fixture(t);

  options.main.isFocused = () => {
    return false;
  };

  binding.capture.mock.mockImplementation(async () => {
    return undefined;
  });
  await takeScreens(options);
  assert.equal(options.onHide.mock.callCount(), 0);
  assert.ok(options.main.isVisible());
  assert.equal(options.main.getOpacity(), 0);
  assert.deepEqual(events, [
    "opacity 1=0",
    34,
    "Electron",
    "Electron"
  ]);
  controller.abort();
  assert.equal(options.main.getOpacity(), 0.9);
  assert.equal(events.at(-1), "opacity 1=0.9");
  assert.equal(events.length, 5);
});

test("不能解析主窗编号时禁止以空排除列表取屏", async t => {
  const {
    options
  } = fixture(t);

  options.main.getMediaSourceId = () => {
    return "screen:1:0";
  };

  await takeScreens(options);
  assert.equal(binding.capture.mock.callCount(), 0);
  assert.ok(events.includes("hide 1"));
  assert.ok(events.includes("Electron"));
});

test("原生取屏期间取消，迟到的失败不会隐藏窗口或重试", async t => {
  const {
    options, controller
  } = fixture(t);

  const pending = Promise.withResolvers();

  binding.capture.mock.mockImplementation(() => {
    return pending.promise;
  });
  const result = takeScreens(options);

  assert.equal(binding.capture.mock.callCount(), 1);
  controller.abort();
  pending.reject(new Error("采集失败"));
  await assert.rejects(result, controller.signal.reason);
  assert.equal(binding.capture.mock.callCount(), 1);
  assert.deepEqual(events, []);
  assert.equal(options.onHide.mock.callCount(), 0);
});

test("滚动截图让出桌面，始终用 Electron 采集 PNG", async t => {
  const {
    options
  } = fixture(t);

  const images = await takeScreens({
    ...options,
    scroll: true
  });

  assert.equal(binding.capture.mock.callCount(), 0);
  assert.equal(options.onHide.mock.callCount(), 1);
  assert.ok(!options.main.isVisible());
  assert.equal(images.length, 2);

  for (const image of images) {
    assert.equal(image.mime, "image/png");
    assert.deepEqual(image.bytes, Buffer.from("png"));
  }
});

function refreshFixture(t) {
  const {
    options, controller
  } = fixture(t);

  const windows = [
    makeWindow(2),
    makeWindow(3),
    makeWindow(4, false)
  ];

  const frame = {
    window: windows[0],
    ready: true,
    image: {},
    displayId: retina.id
  };

  const refresh = refreshOverlay({
    frame: () => {
      return frame;
    },
    windows: () => {
      return windows;
    }
  }, () => {
    return options.main;
  });

  return {
    refresh,
    frame,
    options,
    controller
  };
}

test("F5 只重采目标屏，排除所有可见浮层与主窗，全程不隐藏窗口", async t => {
  const {
    refresh, frame, controller
  } = refreshFixture(t);

  const image = await refresh(2, controller.signal);

  assert.equal(binding.capture.mock.callCount(), 1);
  assert.deepEqual(binding.capture.mock.calls[0].arguments, [
    [
      1002,
      1003,
      1001
    ],
    [
      retina
    ]
  ]);
  assert.deepEqual(events, []);
  assert.equal(image.mime, "image/bmp");
  assert.equal(image.bytes, frame.image.bytes);
  assert.deepEqual(image.bytes.subarray(54), Buffer.alloc(32, 21));
});

test("取消 F5 后丢弃迟到的原生结果，不隐藏窗口或重试", async t => {
  const {
    refresh, frame, controller
  } = refreshFixture(t);

  const previous = frame.image;

  const pending = refresh(2, controller.signal);

  controller.abort();
  await assert.rejects(pending, controller.signal.reason);
  assert.equal(binding.capture.mock.callCount(), 1);
  assert.deepEqual(events, []);
  assert.equal(frame.image, previous);
});

test("F5 原生取屏不可用时临时清除主窗，恢复浮层后还原主窗不透明度", async t => {
  const {
    refresh, controller
  } = refreshFixture(t);

  binding.capture.mock.mockImplementation(async () => {
    return undefined;
  });
  const image = await refresh(2, controller.signal);

  assert.deepEqual(image.bytes.subarray(54), Buffer.alloc(32, 99));
  assert.equal(events[0], "opacity 1=0");
  assert.equal(events.at(-1), "opacity 1=0.9");
  assert.ok(events.includes("hide 2") && events.includes("hide 3"));
  assert.ok(events.includes("show 2") && events.includes("show 3"));
  assert.ok(!events.includes("hide 1"));
});

test("后台截图期间按 F5 又退出，刷新清理不会把已恢复的主窗再次设为透明", async t => {
  const {
    options, refresh, controller, frame
  } = refreshFixture(t);

  options.main.isFocused = () => {
    return false;
  };

  binding.capture.mock.mockImplementation(async () => {
    return undefined;
  });
  await takeScreens(options);
  const overlay = frame.window;

  // 在刷新确实开始收起浮层后取消，复现退出先于刷新清理的顺序。
  const hide = overlay.hide.bind(overlay);

  overlay.hide = () => {
    hide();
    controller.abort();
  };

  await assert.rejects(refresh(2, controller.signal), {
    name: "AbortError"
  });
  assert.equal(options.main.getOpacity(), 0.9);
});
