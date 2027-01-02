/**
 * 用内存存档与模拟窗口覆盖宠物浮层生命周期，不访问用户桌面。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import kinds from "@/modules/pets/species/kinds";

import petAvatar from "./helpers/petAvatar.mjs";
import configureMacPanel, {
  app,
  watchRightClick,
  powerMonitor,
  screen,
  ipcMain,
  ipcRenderer,
  data,
  BrowserWindow
} from "./helpers/petDesktop.mjs";

const fake = new URL("helpers/petDesktop.mjs", import.meta.url).href;

const mockedModules = new Set([
  "electron",
  "@/platform/storage",
  "@/platform/windows/configureMacPanel"
]);

const loader = registerHooks({
  resolve(id, context, next) {
    if (id === "@/platform/pointer/watchRightClick") {
      return {
        shortCircuit: true,
        url: `data:text/javascript,${encodeURIComponent(`export {watchRightClick as default} from ${JSON.stringify(fake)};`)}`
      };
    }

    return mockedModules.has(id) ? {
      shortCircuit: true,
      url: fake
    } : next(id, context);
  }
});

const {
  registerPets
} = await import("@/modules/pets/main");

const {
  pets
} = await import("@/modules/pets/preload");

loader.deregister();

/**
 * 创建主窗和宠物服务，每次测试结束时检查所有显示器事件均已移除。
 * @param t 测试上下文。
 * @returns 主进程服务和各独立窗口。
 */
function fixture(t) {
  data.pets = null;
  data.readOnly = false;
  const windows = [];

  const main = new BrowserWindow({
    x: -900,
    y: 22,
    width: 900,
    height: 630
  });

  const webPreferences = {
    sandbox: true,
    contextIsolation: true,
    nodeIntegration: false
  };

  const openGarden = t.mock.fn();

  const service = registerPets(main, {
    webPreferences,
    openGarden,
    loadWindow: (win, view) => {
      assert.equal(view, "pets");
      assert.equal(win.options.webPreferences, webPreferences);
      assert.deepEqual(win.setIgnoreMouseEvents.mock.calls[0].arguments, [
        true,
        {
          forward: true
        }
      ]);
      windows.push(win);
    }
  });

  const event = {
    sender: main.webContents
  };

  const update = (kind, action) => {
    return ipcMain["pets:update"](event, kind, action);
  };

  t.after(() => {
    app.emit("before-quit");
    assert.deepEqual(screen.eventNames(), []);
    assert.deepEqual(main.eventNames(), []);
  });

  return {
    service,
    openGarden,
    main,
    windows,
    update,
    event
  };
}

for (const [
  platform,
  version,
  protect
] of [
    [
      "darwin",
      "27.2.1",
      true
    ],
    [
      "darwin",
      "26.6.2",
      false
    ],
    [
      "win32",
      "27.0.0",
      false
    ]
  ]) {
  test(`${platform} ${version} 创建和重建桌宠时仅在 Mac 关闭窗口动画，按版本启用点击保护`, t => {
    t.mock.property(process, "platform", platform);
    Object.defineProperty(process, "getSystemVersion", {
      configurable: true,
      value: () => {
        return version;
      }
    });
    t.after(() => {
      delete process.getSystemVersion;
    });
    configureMacPanel.mock.resetCalls();
    const {
      service, windows, update, openGarden
    } = fixture(t);

    configureMacPanel.mock.mockImplementation(win => {
      assert.equal(win.isVisible(), false);
      assert.equal(windows.includes(win), false);
    });
    t.after(() => {
      configureMacPanel.mock.restore();
    });
    service.setEnabled(true);
    update("cat", "toggle");
    service.quiet(true);
    service.quiet(false);
    assert.equal(windows.length, 2);
    assert.equal(configureMacPanel.mock.callCount(), platform === "darwin" ? windows.length : 0);

    for (const win of windows) {
      const {
        calls
      } = win.setVisibleOnAllWorkspaces.mock;

      assert.equal(calls.length, platform === "darwin" ? 1 : 0);

      if (platform === "darwin") {
        assert.deepEqual(calls[0].arguments, [
          true,
          {
            visibleOnFullScreen: true,
            skipTransformProcessType: true
          }
        ]);
      }
    }

    for (const [
      index,
      call
    ] of configureMacPanel.mock.calls.entries()) {
      assert.equal(call.arguments[0], windows[index]);
      assert.equal(call.arguments[1], protect);
    }

    assert.equal(openGarden.mock.callCount(), 0);
  });
}

test("领养仅限主窗口，未领养物种不能操作，重复领养保留独立的成长与偏好", t => {
  const {
    service, windows, update, event, openGarden
  } = fixture(t);

  service.setEnabled(true);
  const old = ipcMain["pets:read"](event);

  const avatar = petAvatar("parrot", {
    seed: 53
  });

  for (const kind of [
    "usage",
    "__proto__",
    "horse",
    null
  ]) {
    assert.throws(() => {
      return update(kind, "adopt");
    });
  }

  assert.throws(() => {
    return ipcMain["pets:avatar"](event, "parrot", avatar);
  }, /领养/u);
  assert.throws(() => {
    return ipcMain["pets:scale"](event, "parrot", 120);
  }, /领养/u);

  for (const kind of kinds.slice(2)) {
    assert.equal(old[kind], undefined);
    assert.throws(() => {
      return update(kind, "toggle");
    }, /领养/u);
    const pet = update(kind, "adopt")[kind];

    assert.equal(pet.xp, 0);
    assert.equal(pet.roaming, false);
    assert.ok(pet.name.length > 0);
  }

  assert.equal(windows.length, 0);
  assert.deepEqual(data.pets.usage, old.usage);
  ipcMain["pets:avatar"](event, "parrot", avatar);
  ipcMain["pets:scale"](event, "parrot", 120);
  ipcMain["pets:update"](event, "parrot", "rename", "小绿");
  update("parrot", "play");
  const saved = update("parrot", "toggle").parrot;

  assert.equal(saved.xp, 12);
  assert.equal(saved.name, "小绿");
  assert.equal(saved.desktopScale, 120);
  assert.deepEqual(saved.avatar, avatar);
  assert.deepEqual(update("parrot", "adopt").parrot, saved);
  assert.deepEqual(data.pets.cat, old.cat);
  assert.equal(data.pets.rabbit.xp, 0);
  assert.equal(windows.length, 1);
  const layer = {
    sender: windows[0].webContents
  };

  assert.throws(() => {
    return ipcMain["pets:update"](layer, "rabbit", "adopt");
  });
  ipcMain["pets:garden"](layer, "rabbit");
  assert.equal(openGarden.mock.callCount(), 0);
  ipcMain["pets:garden"](layer, "parrot");
  assert.equal(ipcMain["pets:status"](event).selected, "parrot");
  update("turtle", "toggle");
  update("parrot", "toggle");
  assert.equal(service.window(), windows[0]);
  update("turtle", "toggle");
  assert.equal(windows[0].closed, true);
});

test("桌面只能放两只，固定和未开启互动也占位，隐藏时仍须先让一只回家", t => {
  const {
    service, update, event, windows
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "fixed");
  update("cat", "toggle");
  update("dog", "toggle");
  update("rabbit", "adopt");
  const full = structuredClone(data.pets);

  assert.throws(() => {
    update("rabbit", "toggle");
  }, /最多同时放 2 只/u);
  assert.deepEqual(data.pets, full);
  assert.equal(windows.length, 1);
  ipcMain["pets:quiet"](event, true);
  assert.throws(() => {
    update("rabbit", "toggle");
  }, /最多同时放 2 只/u);
  update("dog", "toggle");
  update("rabbit", "toggle");
  ipcMain["pets:quiet"](event, false);
  const home = ipcMain["pets:read"](event);

  assert.equal(home.cat.roaming, true);
  assert.equal(home.dog.roaming, false);
  assert.equal(home.rabbit.roaming, true);
  assert.equal(home.cat.roamingMode, "fixed");
});

test("恢复超额档案时仅显示前两只，落选宠物保留档案且不受漏喂扣分影响", t => {
  const {
    service, update, event, windows
  } = fixture(t);

  service.setEnabled(true);
  update("rabbit", "adopt");
  update("rabbit", "play");
  update("rabbit", "interaction");
  update("cat", "toggle");
  update("dog", "toggle");
  const rabbit = structuredClone(data.pets.rabbit);

  data.pets.rabbit.roaming = true;
  service.refresh();
  const win = windows.at(-1);

  win.webContents.ipc.emit("pets:ready", {}, true);
  const restored = ipcMain["pets:read"](event);

  assert.ok(restored.cat.roaming && restored.dog.roaming);
  assert.deepEqual(restored.rabbit, rabbit);
  service.care("rabbit", "missedFeed");
  assert.equal(data.pets.rabbit.xp, rabbit.xp);
  update("dog", "toggle");
  assert.deepEqual(data.pets.rabbit, rabbit);
  assert.equal(update("rabbit", "toggle").rabbit.roaming, true);
});

test("猫狗共用一个桌面窗口，截图期间保持隐藏，切换显示器时重算工作区", t => {
  const {
    service, windows, main, update, event
  } = fixture(t);

  service.setEnabled(true);
  assert.equal(data.pets, null);
  assert.deepEqual(ipcMain["pets:read"](event), data.pets);
  update("cat", "toggle");
  update("dog", "toggle");
  assert.equal(windows.length, 1);
  const [
    win
  ] = windows;

  assert.equal(win.options.x, main.getBounds().x);
  assert.equal(win.options.width, main.getBounds().width);
  assert.equal(win.options.show, false);
  assert.equal(win.options.transparent, true);
  assert.equal(win.options.type, process.platform === "darwin" ? "panel" : undefined);
  assert.equal(win.options.focusable, false);
  assert.equal(win.options.acceptFirstMouse, true);
  assert.equal(win.options.hiddenInMissionControl, true);
  assert.equal(win.options.alwaysOnTop, true);

  if (process.platform === "darwin") {
    assert.deepEqual(win.setHiddenInMissionControl.mock.calls[0].arguments, [
      true
    ]);
  }

  const loading = new AbortController();

  assert.equal(service.prepareForCapture(loading.signal, false), false);
  win.webContents.ipc.emit("pets:ready", {}, true);
  assert.ok(!win.isVisible());
  loading.abort();
  assert.ok(win.isVisible());
  const active = new AbortController();

  assert.equal(service.prepareForCapture(active.signal, false), true);
  assert.ok(!win.isVisible());
  active.abort();
  assert.ok(win.isVisible());
  screen.emit("display-removed");
  assert.deepEqual(win.setBounds.mock.calls[0].arguments[0], main.getBounds());
  update("cat", "toggle");
  assert.ok(!win.closed);
  update("dog", "toggle");
  assert.ok(win.closed);
});

test("macOS 截图先清除宠物图像再隐藏，锁屏与连续截图都保留原窗口透明度", t => {
  t.mock.property(process, "platform", "darwin");
  const {
    service, windows, update
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "toggle");
  const [
    win
  ] = windows;

  win.opacity = 0.8;
  win.webContents.ipc.emit("pets:ready", {}, true);

  for (let i = 0; i < 2; i++) {
    const capture = new AbortController();

    assert.equal(service.prepareForCapture(capture.signal, false), true);
    assert.equal(win.opacityOnHide, 0);
    assert.equal(win.isVisible(), false);
    powerMonitor.emit("lock-screen");
    capture.abort();
    assert.equal(win.opacity, 0);
    assert.equal(win.isVisible(), false);
    powerMonitor.emit("unlock-screen");
    assert.equal(win.opacityOnShow, 0.8);
    assert.equal(win.isVisible(), true);
  }
});

test("截图中重建桌宠窗口时，不恢复旧窗口的透明度，也不提前显示新窗口", t => {
  t.mock.property(process, "platform", "darwin");
  const {
    service, windows, update
  } = fixture(t);

  service.setEnabled(true);
  update("dog", "toggle");
  windows[0].opacity = 0.5;
  windows[0].webContents.ipc.emit("pets:ready", {}, true);
  const capture = new AbortController();

  service.prepareForCapture(capture.signal, false);
  service.refresh();
  windows[1].webContents.ipc.emit("pets:ready", {}, true);
  assert.ok(windows[0].closed && !windows[1].isVisible());
  capture.abort();
  assert.equal(windows[0].opacity, 0);
  assert.equal(windows[1].opacityOnShow, 1);
  assert.ok(windows[1].isVisible());
});

test("隐藏桌宠失败时中止取屏，取消后恢复透明度", t => {
  t.mock.property(process, "platform", "darwin");
  const {
    service, windows, update
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "toggle");
  const [
    win
  ] = windows;

  win.webContents.ipc.emit("pets:ready", {}, true);
  win.hide = t.mock.fn();
  const capture = new AbortController();

  assert.throws(() => {
    service.prepareForCapture(capture.signal, false);
  }, /桌面宠物未能隐藏/u);
  capture.abort();
  assert.equal(win.opacity, 1);
});

test("保留桌宠时暂停鼠标命中和右键定位，锁屏仍能收起，结束后恢复交互", t => {
  t.mock.timers.enable({
    apis: [
      "setInterval"
    ]
  });
  const {
    service, windows, update
  } = fixture(t);

  screen.getCursorScreenPoint = t.mock.fn(() => {
    return {
      x: 0,
      y: 0
    };
  });
  t.after(() => {
    delete screen.getCursorScreenPoint;
  });
  watchRightClick.mock.resetCalls();
  service.setEnabled(true);
  update("cat", "toggle");
  update("cat", "active");
  update("cat", "rightClickMove");
  const [
    win
  ] = windows;

  win.webContents.ipc.emit("pets:ready", {}, true);
  win.webContents.ipc.emit("pets:hit", {}, true);
  t.mock.timers.tick(80);
  assert.equal(watchRightClick.mock.callCount(), 1);
  assert.ok(service.interacting());
  const capture = new AbortController();

  assert.equal(service.prepareForCapture(capture.signal, true), false);
  assert.equal(win.opacity, 1);
  assert.ok(win.isVisible() && !service.interacting());
  assert.equal(win.setIgnoreMouseEvents.mock.calls.at(-1).arguments[0], true);
  assert.equal(watchRightClick.mock.calls[0].result.mock.callCount(), 1);
  powerMonitor.emit("lock-screen");
  assert.ok(!win.isVisible());
  powerMonitor.emit("unlock-screen");
  assert.ok(win.isVisible());
  win.webContents.ipc.emit("pets:hit", {}, true);
  t.mock.timers.tick(160);
  assert.equal(watchRightClick.mock.callCount(), 1);
  assert.ok(!service.interacting());
  capture.abort();
  t.mock.timers.tick(80);
  assert.equal(watchRightClick.mock.callCount(), 2);
  assert.ok(service.interacting());
  assert.equal(win.setIgnoreMouseEvents.mock.calls.at(-1).arguments[0], false);
  update("rabbit", "adopt");
  update("rabbit", "toggle");
  update("rabbit", "active");
  update("rabbit", "rightClickMove");
  update("cat", "toggle");
  t.mock.timers.tick(80);
  assert.equal(watchRightClick.mock.callCount(), 2);
  assert.equal(watchRightClick.mock.calls[1].result.mock.callCount(), 0);
  update("rabbit", "quiet");
  t.mock.timers.tick(80);
  assert.equal(watchRightClick.mock.calls[1].result.mock.callCount(), 1);
});

test("保留宠物的截图重叠时，最后一轮退出后才恢复鼠标交互", t => {
  const {
    service, windows, update
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "toggle");
  const [
    win
  ] = windows;

  win.webContents.ipc.emit("pets:ready", {}, true);
  win.webContents.ipc.emit("pets:hit", {}, true);

  const first = new AbortController();

  const second = new AbortController();

  service.prepareForCapture(first.signal, true);
  service.prepareForCapture(second.signal, true);
  first.abort();
  assert.equal(service.interacting(), false);
  assert.equal(win.setIgnoreMouseEvents.mock.calls.at(-1).arguments[0], true);
  second.abort();
  assert.equal(service.interacting(), true);
});

test("Electron 22 的桌面宠物在主文档重载期间隐藏，重新就绪后才显示", t => {
  const {
    service, windows, update
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "toggle");
  const [
    win
  ] = windows;

  const contents = win.webContents;

  contents.ipc.emit("pets:ready", {}, true);
  contents.emit("did-start-navigation", {}, "file:///pets.html#anchor", true, true);
  assert.ok(win.isVisible());
  contents.emit("did-start-navigation", {}, "file:///pets.html", false, true);
  assert.ok(!win.isVisible());
  contents.ipc.emit("pets:ready", {}, true);
  assert.ok(win.isVisible());
});

test("主窗口独占写入权限，禁用时收起，重启时按存档恢复，加载失败允许重试", t => {
  const {
    service, windows, update, event
  } = fixture(t);

  service.setEnabled(true);
  update("dog", "toggle");
  const layer = {
    sender: windows[0].webContents
  };

  assert.deepEqual(ipcMain["pets:read"](layer), data.pets);
  assert.throws(() => {
    ipcMain["pets:update"](layer, "dog", "feed");
  }, /主窗口/u);
  service.setEnabled(false);
  assert.ok(windows[0].closed && data.pets.dog.roaming);
  assert.throws(() => {
    ipcMain["pets:read"](event);
  }, /宠物页面/u);
  service.setEnabled(true);
  assert.equal(windows.length, 2);
  windows[1].webContents.ipc.emit("pets:ready", {}, false);
  assert.ok(windows[1].closed && data.pets.dog.roaming);
  assert.ok(ipcMain["pets:status"](event).failed);
  ipcMain["pets:quiet"](event, false);
  assert.ok(!ipcMain["pets:status"](event).failed);
  app.emit("before-quit");
  assert.ok(windows[2].closed && data.pets.dog.roaming);
  assert.throws(() => {
    update("cat", "toggle");
  }, /主窗口/u);
  assert.equal(windows.length, 3);
});

test("写入失败回收临时窗口，保留原存档并阻止无效操作", t => {
  const {
    service, windows, update, main
  } = fixture(t);

  service.setEnabled(true);
  data.readOnly = true;
  assert.throws(() => {
    update("cat", "toggle");
  }, /写入失败/u);
  assert.equal(data.pets, null);
  assert.ok(windows[0].closed);
  assert.throws(() => {
    update("other", "toggle");
  }, /主窗口/u);
  assert.equal(main.webContents.send.mock.callCount(), 0);
});

test("广播遇到正在重载的页面时保留已写入的状态，后续操作基于最新档案结算", t => {
  const {
    service, windows, update, main, event
  } = fixture(t);

  service.setEnabled(true);
  const warning = t.mock.method(console, "warn", () => {

    // 预期的广播错误由测试断言，避免写入终端。
  });

  main.webContents.send.mock.mockImplementationOnce(() => {
    throw new Error("页面正在重载");
  });
  update("dog", "toggle");
  const fed = update("dog", "feed");

  const played = update("dog", "play");

  assert.equal(warning.mock.callCount(), 1);
  assert.ok(played.dog.xp > fed.dog.xp);
  assert.equal(windows.length, 1);
  assert.ok(!windows[0].closed);
  assert.deepEqual(ipcMain["pets:read"](event), played);
  assert.deepEqual(windows[0].webContents.send.mock.calls.at(-1).arguments, [
    "pets:changed",
    played,
    "dog",
    "play",
    ipcMain["pets:reaction"](event, "dog")
  ]);
});

test("负坐标屏幕的指针转为浮层本地坐标，截图和收起期间停止读取", t => {
  t.mock.timers.enable({
    apis: [
      "setInterval"
    ]
  });
  const {
    service, windows, update
  } = fixture(t);

  const cursor = t.mock.fn(() => {
    return {
      x: -875,
      y: 67
    };
  });

  screen.getCursorScreenPoint = cursor;
  t.after(() => {
    delete screen.getCursorScreenPoint;
  });
  service.setEnabled(true);
  update("cat", "toggle");
  const [
    win
  ] = windows;

  win.webContents.ipc.emit("pets:ready", {}, true);
  t.mock.timers.tick(80);
  assert.deepEqual(win.webContents.send.mock.calls.at(-1).arguments, [
    "pets:cursor",
    25,
    45
  ]);
  const capture = new AbortController();

  service.prepareForCapture(capture.signal, false);
  t.mock.timers.tick(160);
  assert.equal(cursor.mock.callCount(), 1);
  capture.abort();
  t.mock.timers.tick(80);
  assert.equal(cursor.mock.callCount(), 2);
  update("cat", "toggle");
  t.mock.timers.tick(160);
  assert.equal(cursor.mock.callCount(), 2);
});

test("庭院启用桌面互动，主动打开定位到狗狗，免打扰期间不复活宠物", t => {
  const {
    service, windows, event, update, openGarden
  } = fixture(t);

  service.setEnabled(true);
  update("dog", "toggle");
  update("dog", "interaction");
  assert.equal(data.pets.dog.interaction, true);
  const layer = {
    sender: windows[0].webContents
  };

  ipcMain["pets:garden"](layer, "dog");
  assert.equal(openGarden.mock.callCount(), 1);
  assert.equal(ipcMain["pets:status"](event).selected, "dog");
  assert.equal(ipcMain["pets:status"](event).selected, undefined);
  ipcMain["pets:quiet"](event, true);
  assert.equal(windows[0].closed, true);
  update("dog", "fixed");
  assert.equal(windows.length, 1);
  update("dog", "toggle");
  ipcMain["pets:quiet"](event, false);
  assert.equal(windows.length, 1);
  assert.equal(data.pets.dog.roamingMode, "fixed");
  assert.deepEqual(data.pets.usage, {
    days: []
  });
});

test("临时猫咪预览只接受主窗口的合法阶段，浮层在新建及重载后可重新同步，不打开窗口或写档", t => {
  const {
    service, windows, event, main, update
  } = fixture(t);

  const sender = main.webContents.ipc;

  const sync = ipcMain["pets:syncCatPreview"];

  service.setEnabled(true);
  sender.emit("pets:previewCat", event, 0);
  assert.equal(windows.length, 0);
  assert.equal(data.pets, null);
  update("cat", "toggle");
  const saved = structuredClone(data.pets);

  data.readOnly = true;
  const contents = windows[0].webContents;

  const layer = {
    sender: contents
  };

  contents.send.mock.resetCalls();
  sync(layer);
  sender.emit("pets:previewCat", event, 1);
  sender.emit("pets:previewCat", layer, 2);
  sender.emit("pets:previewCat", {
    ...event,
    senderFrame: {}
  }, 2);
  sync(event);

  for (const invalid of [
    -1,
    3,
    0.5,
    "1",
    true,
    undefined,
    {}
  ]) {
    sender.emit("pets:previewCat", event, invalid);
  }

  contents.emit("did-start-navigation", {}, "file:///pets.html", false, true);
  sync(layer);
  sender.emit("pets:previewCat", event, 2);
  sender.emit("pets:previewCat", event, null);
  assert.deepEqual(contents.send.mock.calls.map(call => {
    return call.arguments;
  }), [
    0,
    1,
    1,
    2,
    null
  ].map(stage => {
    return [
      "pets:catPreview",
      stage
    ];
  }));
  assert.deepEqual(data.pets, saved);
});

test("主文档重载、渲染进程崩溃和停用宠物均结束预览，失效窗口不能请求同步", t => {
  const {
    service, windows, event, main, update
  } = fixture(t);

  const contents = main.webContents;

  service.setEnabled(true);
  update("cat", "toggle");
  const first = windows[0].webContents;

  first.send.mock.resetCalls();
  contents.ipc.emit("pets:previewCat", event, 1);
  contents.emit("did-start-navigation", {
    isMainFrame: true,
    isSameDocument: true
  });
  assert.equal(first.send.mock.callCount(), 1);
  contents.emit("did-start-navigation", {
    isMainFrame: true,
    isSameDocument: false
  });
  contents.ipc.emit("pets:previewCat", event, 0);
  contents.emit("render-process-gone");
  contents.ipc.emit("pets:previewCat", event, 2);
  service.setEnabled(false);
  assert.deepEqual(first.send.mock.calls.map(call => {
    return call.arguments[1];
  }), [
    1,
    null,
    0,
    null,
    2,
    null
  ]);
  contents.ipc.emit("pets:previewCat", event, 2);
  service.setEnabled(true);
  const second = windows[1].webContents;

  ipcMain["pets:syncCatPreview"]({
    sender: first
  });
  assert.equal(second.send.mock.callCount(), 0);
  ipcMain["pets:syncCatPreview"]({
    sender: second
  });
  assert.deepEqual(second.send.mock.calls.at(-1).arguments, [
    "pets:catPreview",
    null
  ]);
});

test("双宠试放经隔离桥按物种同步，切换和退出时恢复原年龄，延迟撤回不覆盖新选择", t => {
  const {
    service, main, event, windows, update
  } = fixture(t);

  service.setEnabled(true);

  ipcRenderer.send = (channel, ...args) => {
    main.webContents.ipc.emit(channel, event, ...args);
  };

  t.after(() => {
    ipcRenderer.removeAllListeners();
    delete ipcRenderer.send;
    delete ipcRenderer.invoke;
  });
  const {
    previewStage, onStagePreview
  } = pets.avatars;

  previewStage("dog", 0);
  assert.equal(windows.length, 0);
  assert.equal(data.pets, null);
  update("dog", "toggle");
  update("fox", "adopt");
  update("fox", "toggle");
  const saved = structuredClone(data.pets);

  data.readOnly = true;
  const layer = windows[0].webContents;

  ipcRenderer.invoke = async (channel, ...args) => {
    return ipcMain[channel]({
      sender: layer
    }, ...args);
  };

  layer.send.mock.mockImplementation((channel, ...args) => {
    ipcRenderer.emit(channel, {}, ...args);
  });

  const dog = [];

  const fox = [];

  const offDog = onStagePreview("dog", stage => {
    dog.push(stage);
  });

  const offFox = onStagePreview("fox", stage => {
    fox.push(stage);
  });

  previewStage("dog", 2);
  previewStage("dog", 2);
  previewStage("fox", 1);
  previewStage("dog", null);
  assert.deepEqual(dog, [
    0,
    2,
    null
  ]);
  assert.deepEqual(fox, [
    null,
    1
  ]);
  previewStage("cat", 2);
  assert.deepEqual(layer.send.mock.calls.at(-1).arguments, [
    "pets:catPreview",
    2
  ]);
  assert.deepEqual(fox, [
    null,
    1,
    null
  ]);
  previewStage("fox", 0);
  assert.deepEqual(layer.send.mock.calls.at(-2).arguments, [
    "pets:catPreview",
    null
  ]);
  previewStage("fox", null);
  offDog();
  offFox();
  assert.equal(ipcRenderer.listenerCount("pets:stagePreview"), 0);
  assert.deepEqual(fox, [
    null,
    1,
    null,
    0,
    null
  ]);
  assert.deepEqual(data.pets, saved);
});

test("试放拦截非法物种、阶段和窗口来源，页面重载、进程退出和工具停用均撤回临时阶段", t => {
  const {
    service, windows, event, main, update
  } = fixture(t);

  service.setEnabled(true);
  update("dog", "toggle");
  const host = main.webContents;

  const layer = windows[0].webContents;

  host.mainFrame = {};
  layer.mainFrame = {};
  event.senderFrame = host.mainFrame;
  const desktop = {
    sender: layer,
    senderFrame: layer.mainFrame
  };

  const sync = ipcMain["pets:syncStagePreview"];

  layer.send.mock.resetCalls();
  host.ipc.emit("pets:previewStage", desktop, "dog", 0);
  host.ipc.emit("pets:previewStage", {
    ...event,
    senderFrame: {}
  }, "dog", 0);
  sync(event, "dog");
  sync({
    ...desktop,
    senderFrame: {}
  }, "dog");

  for (const kind of [
    "__proto__",
    "horse",
    undefined,
    "usage"
  ]) {
    host.ipc.emit("pets:previewStage", event, kind, 1);
    sync(desktop, kind);
  }

  for (const stage of [
    -1,
    .5,
    3,
    "1",
    true,
    undefined,
    {}
  ]) {
    host.ipc.emit("pets:previewStage", event, "dog", stage);
  }

  assert.equal(layer.send.mock.callCount(), 0);
  host.ipc.emit("pets:previewStage", event, "dog", 1);
  host.emit("did-start-navigation", {}, "file:///home.html", false, true);
  host.ipc.emit("pets:previewStage", event, "dog", 2);
  host.emit("render-process-gone");
  host.ipc.emit("pets:previewStage", event, "dog", 0);
  service.setEnabled(false);
  host.ipc.emit("pets:previewStage", event, "dog", 2);
  assert.deepEqual(layer.send.mock.calls.map(call => {
    return call.arguments;
  }), [
    1,
    null,
    2,
    null,
    0,
    null
  ].map(stage => {
    return [
      "pets:stagePreview",
      "dog",
      stage
    ];
  }));
  service.setEnabled(true);
  const fresh = windows[1].webContents;

  sync(desktop, "dog");
  assert.equal(fresh.send.mock.callCount(), 0);
  sync({
    sender: fresh
  }, "dog");
  assert.deepEqual(fresh.send.mock.calls.at(-1).arguments, [
    "pets:stagePreview",
    "dog",
    null
  ]);
});

test("未授权浮层不能提交外观，保存失败保持原档", async t => {
  const {
    service, windows, event, update
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "toggle");
  const layer = {
    sender: windows[0].webContents
  };

  const avatar = petAvatar("cat", {
    base: "#ef8b84",
    seed: 451
  });

  const save = async sender => {
    return ipcMain["pets:avatar"](sender, "cat", avatar);
  };

  await assert.rejects(save(layer));
  data.readOnly = true;
  await assert.rejects(save(event), /写入失败/u);
  assert.equal(data.pets.cat.avatar, undefined);
  data.readOnly = false;
  await save(event);
  assert.deepEqual(data.pets.cat.avatar, avatar);
  assert.equal(data.pets.dog.avatar, undefined);
  assert.deepEqual(data.pets.usage, {
    days: []
  });
});

test("锁屏、截图与休眠交叠时最后一项结束才显示", t => {
  const {
    service, windows, update
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "toggle");
  const [
    win
  ] = windows;

  win.webContents.ipc.emit("pets:ready", {}, true);
  const capture = new AbortController();

  powerMonitor.emit("lock-screen");
  service.prepareForCapture(capture.signal, false);
  powerMonitor.emit("suspend");
  powerMonitor.emit("unlock-screen");
  capture.abort();
  assert.ok(!win.isVisible());
  powerMonitor.emit("resume");
  assert.ok(win.isVisible());
});

test("桌面缩放分宠物保存并广播，浮层和非法输入不能改写", t => {
  const {
    service, update, event, windows
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "toggle");
  const {
    xp
  } = data.pets.cat;

  ipcMain["pets:scale"](event, "cat", 150);
  assert.equal(data.pets.cat.desktopScale, 150);
  assert.equal(data.pets.dog.desktopScale, undefined);
  assert.equal(data.pets.cat.xp, xp);
  assert.equal(ipcMain["pets:read"](event).cat.desktopScale, 150);
  assert.equal(windows[0].webContents.send.mock.calls.at(-1).arguments[1].cat.desktopScale, 150);

  for(const size of [
    null,
    49,
    181,
    75.5,
    "100",
    NaN
  ]) {
    assert.throws(() => {
      return ipcMain["pets:scale"](event, "cat", size);
    });
  }

  assert.throws(() => {
    return ipcMain["pets:scale"]({
      sender: windows[0].webContents
    }, "cat", 100);
  });
  data.readOnly = true;
  assert.throws(() => {
    return ipcMain["pets:scale"](event, "cat", 100);
  });
  assert.equal(data.pets.cat.desktopScale, 150);
});

test("右键移动默认关闭，各宠物分别持久化，切换模式和开关不影响成长", t => {
  const {
    service, update, event
  } = fixture(t);

  service.setEnabled(true);
  const home = ipcMain["pets:read"](event);

  assert.equal(Boolean(home.cat.rightClickMove), false);
  update("cat", "active");
  assert.equal(Boolean(data.pets.cat.rightClickMove), false);
  update("cat", "rightClickMove");
  update("cat", "quiet");
  assert.equal(ipcMain["pets:read"](event).cat.rightClickMove, true);
  assert.equal(Boolean(data.pets.dog.rightClickMove), false);
  update("cat", "rightClickMove");
  assert.equal(data.pets.cat.rightClickMove, false);
  assert.equal(data.pets.cat.xp, home.cat.xp);
  assert.deepEqual(data.pets.usage, home.usage);
  data.pets.cat.rightClickMove = "yes";
  assert.throws(() => {
    return ipcMain["pets:read"](event);
  }, /格式有误/u);
});

test("桌面照顾仅在浮层命中时抑制主窗口激活，离开、隐藏和关闭后释放", t => {
  const {
    service, windows, update, openGarden
  } = fixture(t);

  service.setEnabled(true);
  update("cat", "toggle");
  const [
    win
  ] = windows;

  win.webContents.ipc.emit("pets:ready", {}, true);
  assert.equal(service.interacting(), false);

  for (const action of [
    "feed",
    "play"
  ]) {
    win.webContents.ipc.emit("pets:hit", {}, true);
    assert.equal(service.interacting(), true);
    service.care("cat", action);
    assert.equal(openGarden.mock.callCount(), 0);
    win.webContents.ipc.emit("pets:hit", {}, false);
    assert.equal(service.interacting(), false);
  }

  win.webContents.ipc.emit("pets:hit", {}, true);
  win.hide();
  assert.equal(service.interacting(), false);
  service.setEnabled(false);
  assert.equal(service.interacting(), false);
});

test("桌面菜单照顾和记忆仅限开启互动的可见宠物，保存失败不广播，频率只可由庭院设置", t => {
  const {
    service, update, windows, event
  } = fixture(t);

  service.setEnabled(true);
  update("penguin", "adopt");
  update("penguin", "toggle");
  const [
    win
  ] = windows;

  const layer = {
    sender: win.webContents
  };

  const remember = ipcMain["pets:remember"];

  const care = ipcMain["pets:desktopCare"];

  const frequency = ipcMain["pets:frequency"];

  const gift = {
    type: "gift",
    gift: "ice"
  };

  assert.throws(() => {
    return remember(layer, "penguin", gift);
  });
  win.webContents.ipc.emit("pets:ready", {}, true);
  assert.throws(() => {
    return care(layer, "penguin", "play");
  });
  assert.throws(() => {
    return remember(layer, "penguin", gift);
  });
  update("penguin", "interaction");
  assert.throws(() => {
    return remember(event, "penguin", gift);
  });
  assert.throws(() => {
    return care(event, "penguin", "feed");
  });
  assert.throws(() => {
    return care(layer, "penguin", "rename");
  });
  assert.throws(() => {
    return care(layer, "penguin", "missedFeed");
  });
  assert.throws(() => {
    return frequency(layer, "active");
  });
  assert.throws(() => {
    return frequency(event, "other");
  });
  frequency(event, "active");
  assert.equal(data.pets.frequency, "active");
  const before = win.webContents.send.mock.callCount();

  data.readOnly = true;
  assert.throws(() => {
    return remember(layer, "penguin", gift);
  });
  assert.equal(win.webContents.send.mock.callCount(), before);
  assert.equal(data.pets.penguin.memory, undefined);
  data.readOnly = false;
  remember(layer, "penguin", gift);
  assert.equal(data.pets.penguin.memory.gifts.ice, 1);
  assert.equal(data.pets.penguin.xp, 0);
  care(layer, "penguin", "play");
  assert.equal(data.pets.penguin.xp, 12);
  assert.equal(ipcMain["pets:reaction"](layer, "penguin").pose, "play");
  assert.throws(() => {
    return care(layer, "penguin", "play");
  });
  win.hide();
  assert.throws(() => {
    return remember(layer, "penguin", gift);
  });
  service.setEnabled(false);
  assert.throws(() => {
    return frequency(event, "quiet");
  });
});

test("仅启用桌宠互动时检测五分钟空闲，截图静默区间不读取，恢复只通知一次", t => {
  t.mock.timers.enable({
    apis: [
      "Date",
      "setInterval"
    ],
    now: 1_800_000_000_000
  });
  const {
    service, windows, update
  } = fixture(t);

  let seconds = 305;

  screen.getCursorScreenPoint = () => {
    return {
      x: 20,
      y: 20
    };
  };

  powerMonitor.getSystemIdleTime = t.mock.fn(() => {
    return seconds;
  });

  powerMonitor.getSystemIdleState = () => {
    return "idle";
  };

  t.after(() => {
    delete screen.getCursorScreenPoint;
    delete powerMonitor.getSystemIdleTime;
    delete powerMonitor.getSystemIdleState;
  });
  service.setEnabled(true);
  update("cat", "toggle");
  const [
    win
  ] = windows;

  win.webContents.ipc.emit("pets:ready", {}, true);
  t.mock.timers.tick(80);
  assert.equal(powerMonitor.getSystemIdleTime.mock.callCount(), 0);
  update("cat", "interaction");
  t.mock.timers.tick(2200);
  t.mock.timers.tick(2200);
  const capture = new AbortController();

  service.prepareForCapture(capture.signal, true);
  const samples = powerMonitor.getSystemIdleTime.mock.callCount();

  seconds = 0;
  t.mock.timers.tick(2200);
  assert.equal(powerMonitor.getSystemIdleTime.mock.callCount(), samples);
  capture.abort();
  t.mock.timers.tick(2200);
  const events = win.webContents.send.mock.calls.map(call => {
    return call.arguments;
  }).filter(([
    channel
  ]) => {
    return channel === "pets:idle" || channel === "pets:passive";
  });

  assert.deepEqual(events, [
    [
      "pets:idle",
      true
    ],
    [
      "pets:passive",
      true
    ],
    [
      "pets:passive",
      false
    ],
    [
      "pets:idle",
      false
    ]
  ]);
});
