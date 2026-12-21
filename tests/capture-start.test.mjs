import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";

// 在当前测试进程模拟 Electron，避免读取真实屏幕、启动桌面窗口。
const fake =
  `data:text/javascript,${
    encodeURIComponent(`
  import {EventEmitter} from "node:events";
  export const ipcMain = new EventEmitter();
  export const screen = {};
  export const paint = {};
  export function setTimeout(ms) {
    Object.assign(paint, Promise.withResolvers());
    paint.ms = ms;
    return paint.promise;
  }
`)}`;

const loader = registerHooks({
  resolve(specifier, context, nextResolve) {
    return specifier === "electron" || specifier === "node:timers/promises"
      ? {
        shortCircuit: true,
        url: fake
      }
      : nextResolve(specifier, context);
  }
});

const {
  createOverlays
} = await import("@/modules/screenshot/main/overlays");

loader.deregister();

const {
  ipcMain, screen, paint
} = await import(fake);

const displays = [
  {
    id: 12
  },
  {
    id: 85
  }
];

screen.getAllDisplays = () => {
  return displays;
};

screen.getCursorScreenPoint = () => {
  return displays[1];
};

screen.getDisplayNearestPoint = display => {
  return display;
};

const images = displays.
    map(display => {
      return {
        display,
        bytes: Uint8Array.of(display.id),
        mime: "image/png"
      };
    }).
    toReversed();

function fixtures(t) {
  const windows = [];

  const overlays = createOverlays(() => {
    // eslint-disable-next-line unicorn/prefer-event-target -- 用 Electron 窗口的 once 和 off 事件模型检查清理。
    const window = new EventEmitter();

    // eslint-disable-next-line unicorn/prefer-event-target -- 模拟独立的 webContents 编号和加载事件。
    window.webContents = new EventEmitter();
    window.webContents.id = windows.length + 1;

    window.setBounds = t.mock.fn();
    window.setAlwaysOnTop = t.mock.fn();
    window.setVisibleOnAllWorkspaces = t.mock.fn();
    window.setIgnoreMouseEvents = t.mock.fn(value => {
      window.ignoringMouse = value;
    });
    window.opacity = 1;

    window.setOpacity = t.mock.fn(value => {
      window.opacity = value;
    });

    window.showInactive = () => {
      window.opacityOnShow = window.opacity;
      window.shown = true;
    };

    window.focus = () => {
      window.opacityOnFocus = window.opacity;
      window.focused = true;
    };

    window.isVisible = () => {
      return Boolean(window.shown);
    };

    window.hide = () => {
      window.opacityOnHide = window.opacity;
      window.shown = false;
    };

    window.isDestroyed = () => {
      return Boolean(window.closed);
    };

    window.destroy = () => {
      window.closed = true;
      window.emit("closed");
    };

    windows.push(window);

    return window;
  });

  t.after(() => {
    overlays.finish();
    assert.equal(ipcMain.listenerCount("capture:ready"), 0);

    for (const window of windows) {
      assert.ok(window.closed);
      assert.equal(window.webContents.listenerCount("did-fail-load"), 0);
    }
  });

  return {
    overlays,
    windows
  };
}

async function startMacCapture(t) {
  t.mock.property(process, "platform", "darwin");
  const {
    overlays, windows
  } = fixtures(t);

  const done = overlays.show(Promise.resolve(images));

  await overlays.frame(1).loaded;

  for (const window of windows) {
    ipcMain.emit("capture:ready", {
      sender: window.webContents
    });
  }

  return {
    overlays,
    windows,
    done
  };
}

test("macOS 各屏浮层在全透明时显示，首帧合成后一起恢复并聚焦目标屏幕", async t => {
  const {
    overlays, windows, done
  } = await startMacCapture(t);

  assert.equal(windows[0].opacityOnShow, 0);
  assert.equal(windows[1].opacityOnShow, 0);
  assert.equal(windows[0].opacity, 0);
  assert.equal(windows[1].opacity, 0);
  assert.ok(windows.every(win => {
    return win.ignoringMouse;
  }));
  assert.ok(!windows[1].focused);
  assert.equal(paint.ms, 34);
  paint.resolve();
  await paint.promise;
  assert.equal(windows[0].opacity, 1);
  assert.equal(windows[1].opacityOnFocus, 1);
  assert.ok(windows.every(win => {
    return !win.ignoringMouse;
  }));
  assert.ok(!windows[0].focused);

  for (const window of windows) {
    assert.deepEqual(window.setVisibleOnAllWorkspaces.mock.calls[0].arguments, [
      true,
      {
        visibleOnFullScreen: true,
        skipTransformProcessType: true
      }
    ]);
  }

  overlays.finish();
  await done;
  assert.equal(windows[0].opacityOnHide, 0);
  assert.equal(windows[1].opacityOnHide, 0);
});

test("macOS 取屏后立即准备透明浮层，入场完成仍要等所有画布就绪才能操作", async t => {
  t.mock.property(process, "platform", "darwin");
  const {
    overlays, windows
  } = fixtures(t);

  const pending = Promise.withResolvers();

  const marks = [];

  const done = overlays.show(pending.promise, 12, stage => {
    marks.push(stage);
  });

  assert.ok(windows.every(win => {
    return !win.shown;
  }));
  pending.resolve(images);
  await overlays.frame(1).loaded;
  assert.ok(windows.every(win => {
    return win.shown && !win.opacity && win.ignoringMouse;
  }));
  const entrance = paint.promise;

  paint.resolve();
  await entrance;

  for (const win of windows) {
    assert.ok(!win.focused && !win.opacity && win.ignoringMouse);
    ipcMain.emit("capture:ready", {
      sender: win.webContents
    });
  }

  await entrance;
  assert.equal(paint.promise, entrance);
  assert.ok(windows[0].focused && !windows[1].focused);
  assert.ok(windows.every(win => {
    return win.opacity === 1 && !win.ignoringMouse;
  }));
  await Promise.resolve();
  assert.deepEqual(marks, [
    "captured",
    "dispatch",
    "painted",
    "shown"
  ]);
  overlays.finish();
  await done;
});

test("macOS 在合成首帧时取消不会再次显示或聚焦已销毁的浮层", async t => {
  const {
    overlays, windows, done
  } = await startMacCapture(t);

  overlays.finish();
  await done;
  paint.resolve();
  await paint.promise;

  for (const window of windows) {
    assert.ok(window.closed && !window.focused);
    assert.equal(window.opacity, 0);
  }
});

test("macOS 透明浮层取消时隐藏失败，仍会销毁各屏窗口并允许下一次截图", async t => {
  t.mock.property(process, "platform", "darwin");
  const {
    overlays, windows
  } = fixtures(t);

  const done = overlays.show(Promise.resolve(images));

  await overlays.frame(1).loaded;

  windows[0].hide = () => {
    throw new Error("系统拒绝隐藏窗口");
  };

  windows[1].close = t.mock.fn(windows[1].destroy);

  windows[1].destroy = () => {
    throw new Error("系统拒绝直接销毁窗口");
  };

  overlays.finish();
  assert.equal(await done, undefined);
  assert.equal(windows[1].close.mock.callCount(), 1);
  assert.ok(windows.every(window => {
    return window.closed;
  }));
  assert.deepEqual(overlays.windows(), []);
  assert.equal(ipcMain.listenerCount("capture:ready"), 0);
  paint.resolve();

  const next = overlays.show(Promise.resolve(images));

  await overlays.frame(3).loaded;
  overlays.finish();
  paint.resolve();
  assert.equal(await next, undefined);
});

test("采集期间并行启动隐藏浮层，乱序画面按显示器配对并等全部绘制后一起显示", async t => {
  t.mock.property(process, "platform", "win32");
  const {
    overlays, windows
  } = fixtures(t);

  const pending = Promise.withResolvers();

  const done = overlays.show(pending.promise);

  assert.equal(windows.length, 2);
  const left = overlays.frame(1);

  assert.equal(left.image, undefined);
  assert.ok(!windows[0].shown);
  pending.resolve(images);
  await left.loaded;
  assert.deepEqual(left.image.bytes, Uint8Array.of(12));
  assert.deepEqual(overlays.frame(2).image.bytes, Uint8Array.of(85));
  ipcMain.emit("capture:ready", {
    sender: windows[0].webContents
  });
  assert.ok(!windows[0].shown);
  ipcMain.emit("capture:ready", {
    sender: windows[1].webContents
  });
  assert.ok(windows[0].shown && windows[1].shown);
  assert.equal(windows[0].setOpacity.mock.callCount(), 0);
  assert.equal(windows[1].setOpacity.mock.callCount(), 0);
  assert.ok(!windows[0].focused && windows[1].focused);
  overlays.finish(left.image.bytes);
  assert.deepEqual(await done, left.image.bytes);
});

test("提前取消解除原图等待，迟到的失败不会终止下一次截图", async t => {
  const {
    overlays
  } = fixtures(t);

  const pending = Promise.withResolvers();

  const first = overlays.show(pending.promise);

  const old = overlays.frame(1);

  overlays.finish();
  await old.loaded;
  assert.equal(await first, undefined);
  const next = overlays.show(Promise.resolve(images));

  pending.reject(new Error("已取消"));
  await overlays.frame(3).loaded;
  assert.equal(old.image, undefined);
  assert.equal(overlays.frame(1), undefined);
  assert.deepEqual(overlays.frame(3).image.bytes, Uint8Array.of(12));
  overlays.finish();
  await next;
});

test("任一屏幕浮层加载失败或采集失败都立即清理其他窗口", async t => {
  const {
    overlays, windows
  } = fixtures(t);

  const pending = Promise.withResolvers();

  const first = overlays.show(pending.promise);

  windows[0].webContents.emit("did-fail-load");
  await assert.rejects(first, /加载失败/u);
  assert.ok(windows[1].closed);
  pending.resolve(images);
  const rejected = Promise.reject(new Error("采集异常"));

  await assert.rejects(overlays.show(rejected), /采集异常/u);
  const missing = Promise.resolve(images.slice(1));

  await assert.rejects(overlays.show(missing), /显示器已变化/u);
  assert.equal(overlays.frame(6), undefined);
});
