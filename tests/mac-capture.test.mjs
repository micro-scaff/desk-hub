/**
 * 只使用合成 BGRA 像素，原生与 Electron 两条取屏路径都不接触测试机桌面。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const fake =
  `data:text/javascript,${
    encodeURIComponent(`
  import {EventEmitter} from "node:events";
  export const events = [];
  export const powerMonitor = new EventEmitter();
  export const screen = Object.assign(new EventEmitter(), {
    getAllDisplays: () => [
      {id: 21, size: {width: 2, height: 1}, bounds: {x: 0, y: 0, width: 2, height: 1}, scaleFactor: 2},
      {id: 22, size: {width: 3, height: 2}, scaleFactor: 1}
    ],
    getDisplayMatching: () => ({displayFrequency: 120}),
    getCursorScreenPoint: () => ({x: 0, y: 0})
  });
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
  export function readWindowBounds() {
    const rows = [1008, 0, 0, 2, 1, 1009, 0, 0, 1, 1];
    const data = Buffer.alloc(rows.length * 8);
    rows.forEach((value, i) => data.writeDoubleLE(value, i * 8));
    return data;
  }
  export default function loadMacCapture() { return binding; }
  loadMacCapture.invalidateDisplays = () => binding.invalidateDisplays?.();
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
      setIgnoreMouseEvents() {},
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
    if (id === "./readWindowBounds" && context.parentURL?.endsWith("/windowSnapshot.ts")) {
      return {
        url: `data:text/javascript,${encodeURIComponent(`export {readWindowBounds as default} from ${JSON.stringify(fake)};`)}`,
        shortCircuit: true
      };
    }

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

const {
  default: macScreens
} = await import("@/modules/screenshot/main/screens/macScreens");

const {
  default: watchDisplays
} = await import("@/modules/screenshot/main/screens/watchDisplays");

loader.deregister();
const {
  events, binding, makeWindow, systemPreferences, screen, powerMonitor
} = await import(fake);

function fixture(t) {
  t.mock.property(process, "platform", "darwin");
  events.length = 0;
  binding.invalidateDisplays = t.mock.fn();
  binding.capture = t.mock.fn(async (_excluded, targets) => {
    return targets.map(({
      id, width, height
    }) => {
      return Buffer.alloc(54 + width * height * 4, id);
    });
  });

  const controller = new AbortController();

  const options = {
    main: makeWindow(1),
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

test("普通截图保留前台主窗，不等隐藏动画，Retina 按物理像素取屏", async t => {
  const {
    options
  } = fixture(t);

  const [
    first,
    second
  ] = await takeScreens(options);

  assert.equal(binding.capture.mock.callCount(), 1);
  assert.deepEqual(binding.capture.mock.calls[0].arguments, [
    [],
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
  const buffers = await binding.capture.mock.calls[0].result;

  assert.equal(first.bytes, buffers[0]);
  assert.equal(second.bytes, buffers[1]);
  assert.equal(first.bytes.toString("ascii", 0, 2), "BM");
  assert.equal(first.bytes.readUInt32LE(2), 86);
  assert.equal(first.bytes.readUInt32LE(10), 54);
  assert.equal(first.bytes.readUInt32LE(30), 0);
  assert.equal(first.bytes.readUInt32LE(34), 32);
  assert.equal(first.bytes.readInt32LE(18), 4);
  assert.equal(first.bytes.readInt32LE(22), -2);
  assert.deepEqual(first.bytes.subarray(54), Buffer.alloc(32, 21));
  assert.deepEqual(second.bytes.subarray(54), Buffer.alloc(24, 22));
  assert.equal(binding.invalidateDisplays.mock.callCount(), 0);
});

test("唤醒清除显示器缓存，插拔、缩放或旋转还会取消当前截图，工作区变化除外", t => {
  fixture(t);
  const cancel = t.mock.fn();

  const stop = watchDisplays(cancel);

  screen.emit("display-metrics-changed", {}, {}, [
    "workArea"
  ]);
  assert.equal(binding.invalidateDisplays.mock.callCount(), 0);
  powerMonitor.emit("resume");
  assert.equal(binding.invalidateDisplays.mock.callCount(), 1);
  assert.equal(cancel.mock.callCount(), 0);
  screen.emit("display-added");
  screen.emit("display-removed");

  for (const metric of [
    "bounds",
    "scaleFactor",
    "rotation"
  ]) {
    screen.emit("display-metrics-changed", {}, {}, [
      metric
    ]);
  }

  assert.equal(binding.invalidateDisplays.mock.callCount(), 6);
  assert.equal(cancel.mock.callCount(), 5);
  stop();
  assert.deepEqual(powerMonitor.eventNames(), []);
  assert.deepEqual(screen.eventNames(), []);
});

test("旧原生模块的纯 BGRA 与预留头的原生位图逐字节一致", async t => {
  const {
    options
  } = fixture(t);

  const prepared = await takeScreens(options);

  binding.capture.mock.mockImplementation(async () => {
    return [
      Buffer.alloc(32, 21),
      Buffer.alloc(24, 22)
    ];
  });
  assert.deepEqual(await takeScreens(options), prepared);
  assert.deepEqual(events, []);
});

test("取屏期间撤销录屏权限会丢弃画面和显示器缓存，再次触发时不调用原生模块", async t => {
  const {
    options
  } = fixture(t);

  const request = macScreens(binding, options.signal, []);

  t.mock.method(systemPreferences, "getMediaAccessStatus", () => {
    return "denied";
  });
  assert.equal(await request, undefined);
  assert.equal(binding.invalidateDisplays.mock.callCount(), 1);
  assert.equal(await macScreens(binding, options.signal, []), undefined);
  assert.equal(binding.capture.mock.callCount(), 1);
  assert.equal(binding.invalidateDisplays.mock.callCount(), 2);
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
  test(`原生取屏${reason}时保持主窗不变，整批回退到 Electron`, async t => {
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
    assert.equal(binding.invalidateDisplays.mock.callCount(), 1);
    assert.equal(options.onHide.mock.callCount(), 0);
    assert.deepEqual(events, [
      "Electron",
      "Electron"
    ]);
    assert.deepEqual(first.bytes.subarray(54), Buffer.alloc(32, 99));
    assert.deepEqual(second.bytes.subarray(54), Buffer.alloc(24, 99));
  });
}

test("后台主窗回退到 Electron 时保留可见部分，结束后不再操作主窗", async t => {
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
  assert.equal(options.main.getOpacity(), 0.9);
  controller.abort();
  assert.deepEqual(events, [
    "Electron",
    "Electron"
  ]);
});

test("原生截图无需读取后台主窗的窗口编号或判断遮挡关系", async t => {
  const {
    options
  } = fixture(t);

  options.main.getMediaSourceId = t.mock.fn();
  options.main.isFocused = t.mock.fn(() => {
    return false;
  });

  await takeScreens(options);
  assert.equal(options.main.getMediaSourceId.mock.callCount(), 0);
  assert.equal(options.main.isFocused.mock.callCount(), 0);
  assert.equal(binding.capture.mock.callCount(), 1);
  assert.deepEqual(binding.capture.mock.calls[0].arguments[0], []);
  assert.deepEqual(events, []);
});

test("开启隐藏后，主窗编号无效时先隐藏前台主窗再回退，不使用空过滤列表", async t => {
  const {
    options
  } = fixture(t);

  options.main.getMediaSourceId = () => {
    return "screen:1:0";
  };

  await takeScreens({
    ...options,
    hideMainWindow: true
  });
  assert.equal(binding.capture.mock.callCount(), 0);
  assert.equal(options.onHide.mock.callCount(), 1);
  assert.deepEqual(events, [
    "opacity 1=0",
    "hide 1",
    34,
    "opacity 1=0.9",
    "Electron",
    "Electron"
  ]);
});

for (const hideMainWindow of [
  false,
  true
]) {
  test(`${hideMainWindow ? "开启" : "关闭"}隐藏后取消原生取屏，迟到的失败不会隐藏窗口或重试`, async t => {
    const {
      options, controller
    } = fixture(t);

    const pending = Promise.withResolvers();

    binding.capture.mock.mockImplementation(() => {
      return pending.promise;
    });
    const result = takeScreens({
      ...options,
      hideMainWindow
    });

    assert.equal(binding.capture.mock.callCount(), 1);
    controller.abort();
    pending.reject(new Error("采集失败"));
    await assert.rejects(result, controller.signal.reason);
    assert.equal(binding.capture.mock.callCount(), 1);
    assert.equal(binding.invalidateDisplays.mock.callCount(), 0);
    assert.deepEqual(events, []);
    assert.equal(options.onHide.mock.callCount(), 0);
  });
}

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

function refreshFixture(t, hideMainWindow = false, getPetWindow = undefined) {
  const {
    controller, options
  } = fixture(t);

  options.hideMainWindow = hideMainWindow;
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

  const finish = t.mock.fn();

  const refresh = refreshOverlay({
    finish,
    frame: () => {
      return frame;
    },
    windows: () => {
      return windows;
    }
  }, hideMainWindow ? () => {
    return options.main;
  } : undefined, getPetWindow);

  return {
    refresh,
    finish,
    frame,
    options,
    controller
  };
}

for (const fallback of [
  false,
  true
]) {
  test(`${fallback ? "回退" : "原生"}取屏保留桌宠像素时，首帧和 F5 自动选窗都跳过透明宠物层`, async t => {
    const pet = makeWindow(8);

    const getPetWindow = () => {
      return pet;
    };

    const {
      refresh, options
    } = refreshFixture(t, false, getPetWindow);

    if (fallback) {
      binding.capture.mock.mockImplementation(async () => {
        return undefined;
      });
    }

    const [
      first
    ] = await takeScreens({
      ...options,
      getPetWindow,
      detectWindows: true
    });

    const next = await refresh(2, options.signal, true);

    const expected = [
      {
        x: 0,
        y: 0,
        width: 2,
        height: 2
      }
    ];

    assert.deepEqual(first.windows, expected);
    assert.deepEqual(next.windows, expected);
    assert.equal(pet.isVisible(), true);
    assert.deepEqual(binding.capture.mock.calls.map(call => {
      return call.arguments[0];
    }), [
      [],
      [
        1002,
        1003
      ]
    ]);
  });
}

test("F5 只重采目标屏，仅排除可见的截图浮层，全程不隐藏窗口", async t => {
  const {
    refresh, frame, controller
  } = refreshFixture(t);

  const image = await refresh(2, controller.signal);

  assert.equal(binding.capture.mock.callCount(), 1);
  assert.deepEqual(binding.capture.mock.calls[0].arguments, [
    [
      1002,
      1003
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

test("开启隐藏后，首帧按系统编号排除主窗，F5 同时排除主窗和可见浮层", async t => {
  const {
    refresh, options
  } = refreshFixture(t, true);

  await takeScreens(options);
  await refresh(2, options.signal);
  assert.deepEqual(binding.capture.mock.calls.map(call => {
    return call.arguments[0];
  }), [
    [
      1001
    ],
    [
      1002,
      1003,
      1001
    ]
  ]);
  assert.deepEqual(events, []);
  assert.equal(options.onHide.mock.callCount(), 0);
});

test("开启隐藏后，首帧跳过已隐藏的主窗，F5 跳过已最小化的主窗", async t => {
  const {
    refresh, options
  } = refreshFixture(t, true);

  options.main.visible = false;
  await takeScreens(options);
  options.main.visible = true;

  options.main.isMinimized = () => {
    return true;
  };

  await refresh(2, options.signal);
  assert.deepEqual(binding.capture.mock.calls[0].arguments[0], []);
  assert.deepEqual(binding.capture.mock.calls[1].arguments[0], [
    1002,
    1003
  ]);
  assert.deepEqual(events, []);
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

test("取消后立即重开，旧 F5 不阻塞新截图，也不能解开新一轮的刷新锁", async t => {
  const {
    refresh, controller, frame
  } = refreshFixture(t);

  const first = Promise.withResolvers();

  const next = Promise.withResolvers();

  binding.capture.mock.mockImplementationOnce(() => {
    return first.promise;
  });
  const old = refresh(2, controller.signal);

  controller.abort();
  binding.capture.mock.mockImplementationOnce(() => {
    return next.promise;
  });
  const {
    signal
  } = new AbortController();

  const current = refresh(2, signal);

  first.resolve(undefined);
  await assert.rejects(old, controller.signal.reason);
  await assert.rejects(refresh(2, signal), /截图窗口不可用/u);
  assert.equal(binding.capture.mock.callCount(), 2);
  next.resolve([
    Buffer.alloc(86, 21)
  ]);
  const image = await current;

  assert.equal(frame.image.bytes, image.bytes);
  assert.deepEqual(image.bytes.subarray(54), Buffer.alloc(32, 21));
  assert.deepEqual(events, []);
});

test("F5 原生取屏不可用时只收起和恢复可见的截图浮层", async t => {
  const {
    refresh, controller
  } = refreshFixture(t);

  binding.capture.mock.mockImplementation(async () => {
    return undefined;
  });
  const image = await refresh(2, controller.signal);

  assert.deepEqual(image.bytes.subarray(54), Buffer.alloc(32, 99));
  assert.deepEqual(events.filter(event => {
    return typeof event === "string" && !event.startsWith("opacity");
  }), [
    "hide 2",
    "hide 3",
    "Electron",
    "show 2",
    "show 3",
    "focus 2"
  ]);
});

test("F5 回退后浮层无法重新显示时结束本轮截图，同时恢复主窗", async t => {
  const {
    refresh, controller, frame, options, finish
  } = refreshFixture(t, true);

  binding.capture.mock.mockImplementation(async () => {
    return undefined;
  });

  frame.window.showInactive = () => {
    throw new Error("浮层显示失败");
  };

  await assert.rejects(refresh(2, controller.signal), /浮层显示失败/u);
  assert.equal(options.main.opacity, 0.9);
  assert.equal(finish.mock.callCount(), 1);
  assert.equal(finish.mock.calls[0].arguments[0], undefined);
  assert.match(finish.mock.calls[0].arguments[1].message, /浮层显示失败/u);
});

test("开启隐藏后，原生首帧成功但 F5 回退时临时清除主窗并还原不透明度", async t => {
  const {
    refresh, options
  } = refreshFixture(t, true);

  await takeScreens(options);
  binding.capture.mock.mockImplementation(async () => {
    return undefined;
  });
  await refresh(2, options.signal);
  assert.equal(events[0], "opacity 1=0");
  assert.ok(events.includes("Electron"));
  assert.equal(events.at(-1), "opacity 1=0.9");
  assert.ok(!events.includes("hide 1"));
});

test("取消 F5 回退时立即还原主窗，迟到的清理不能覆盖新一轮透明度", async t => {
  const {
    refresh, options, controller, frame
  } = refreshFixture(t, true);

  frame.window.getMediaSourceId = () => {
    return "screen:1:0";
  };

  const pending = refresh(2, options.signal);

  await Promise.resolve();
  const hidden = options.main.getOpacity();

  controller.abort();
  const restored = options.main.getOpacity();

  options.main.setOpacity(0.6);
  await assert.rejects(pending, {
    name: "AbortError"
  });
  assert.equal(hidden, 0);
  assert.equal(restored, 0.9);
  assert.equal(options.main.getOpacity(), 0.6);
  assert.ok(!events.includes("Electron"));
});

test("开启隐藏后，后台主窗回退时保持原位透明，F5 中途退出只恢复一次", async t => {
  const {
    refresh, options, controller, frame
  } = refreshFixture(t, true);

  options.main.isFocused = () => {
    return false;
  };

  binding.capture.mock.mockImplementation(async () => {
    return undefined;
  });
  await takeScreens(options);
  assert.equal(options.main.getOpacity(), 0);
  assert.ok(options.main.isVisible());
  assert.equal(options.onHide.mock.callCount(), 0);
  const hide = frame.window.hide.bind(frame.window);

  frame.window.hide = () => {
    hide();
    controller.abort();
  };

  await assert.rejects(refresh(2, options.signal), {
    name: "AbortError"
  });
  assert.equal(options.main.getOpacity(), 0.9);
  assert.deepEqual(events.filter(event => {
    return String(event).startsWith("opacity 1=");
  }), [
    "opacity 1=0",
    "opacity 1=0.9"
  ]);
});

test("F5 无法解析浮层编号时收起浮层再回退，避免截到截图界面", async t => {
  const {
    refresh, controller, frame
  } = refreshFixture(t);

  frame.window.getMediaSourceId = () => {
    return "screen:1:0";
  };

  await refresh(2, controller.signal);

  assert.equal(binding.capture.mock.callCount(), 0);
  assert.ok(events.includes("hide 2"));
  assert.ok(events.indexOf("hide 2") < events.indexOf("Electron"));
});

test("F5 收起浮层时取消，不再取屏、显示或聚焦浮层", async t => {
  const {
    refresh, controller, frame
  } = refreshFixture(t);

  binding.capture.mock.mockImplementation(async () => {
    return undefined;
  });
  const previous = frame.image;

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
  assert.equal(frame.image, previous);
  assert.ok(events.includes("hide 2"));
  assert.ok(events.every(event => {
    return !(/^(?:Electron|show |focus )/u).test(event);
  }));
});
