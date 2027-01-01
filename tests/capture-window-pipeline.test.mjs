/**
 * 使用合成窗口及真实的截图 IPC 处理器，验证慢速选窗不能阻塞首帧或覆盖下一帧。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import moveCursor from "@/shared/capture/components/Selection/moveCursor";
import pendingWindow from "@/shared/capture/utils/drag/pendingWindow";

const fake = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const handlers = {};
  export const ipcMain = Object.assign(new EventEmitter(), {handle(key, fn){ handlers[key] = fn; }});
  export const ipcRenderer = {invoke(key){return handlers[key]({sender:{id:1}});}};
  export const screen = {getCursorScreenPoint:()=>({x:15,y:20}),dipToScreenRect:(_,bounds)=>bounds};
  export const validateImage = () => {};
  export const state = {};
  export default signal => state.read(signal);
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    if (id === "./output/registerOutput" || id === "./screens/refreshOverlay") {
      return {
        shortCircuit: true,
        url: "data:text/javascript,export default () => {}"
      };
    }

    return [
      "electron",
      "./readWindowBounds",
      "@/platform/images"
    ].includes(id) ? {
        shortCircuit: true,
        url: fake
      } : next(id, context);
  }
});

const {
  default: registerActions
} = await import("@/modules/screenshot/main/registerActions");

const {
  default: withWindows
} = await import("@/modules/screenshot/main/screens/withWindows");

const {
  capture
} = await import("@/modules/screenshot/preload");

const {
  handlers, ipcMain, state
} = await import(fake);

loader.deregister();

const bounds = {
  x: 0,
  y: 0,
  width: 100,
  height: 80
};

const target = {
  x: 10,
  y: 5,
  width: 50,
  height: 40
};

/**
 * 创建虚拟屏幕和控制返回顺序的系统窗口快照。
 * @param t 当前用例的测试上下文。
 * @param platform 模拟的平台。
 * @returns 当前帧、选窗任务及其取消控制器。
 */
function setup(t, platform) {
  t.mock.property(process, "platform", platform);
  const read = Promise.withResolvers();

  const controller = new AbortController();

  const bytes = Buffer.alloc(24);

  bytes.writeUInt32BE(100, 16);
  bytes.writeUInt32BE(80, 20);
  const image = {
    display: {
      bounds
    },
    bytes,
    mime: "image/png"
  };

  const frame = {
    image
  };

  state.read = t.mock.fn(() => {
    return read.promise;
  });

  const overlay = {
    isVisible: () => {
      return true;
    },
    isDestroyed: () => {
      return false;
    },
    getMediaSourceId: () => {
      return "window:99:1";
    },
    getNativeWindowHandle: () => {
      return Buffer.from([
        99,
        0,
        0,
        0
      ]);
    }
  };

  const windows = Buffer.alloc(80);

  for (const [
    i,
    value
  ] of [
      99,
      0,
      0,
      100,
      80,
      3,
      10,
      5,
      60,
      45
    ].entries()) {
    windows.writeDoubleLE(value, 8 * i);
  }

  const first = {
    getOverlays: () => {
      return [
        overlay
      ];
    }
  };

  t.after(() => {
    controller.abort();
    ipcMain.removeAllListeners();
  });

  registerActions({
    host: {
      canExtract: () => {
        return true;
      }
    },
    session: {},
    overlays: {
      frame: id => {
        return id === 1 ? frame : undefined;
      }
    },
    waitForActivation: t.mock.fn(),
    signal: () => {
      return controller.signal;
    },
    plan: {
      initial: t.mock.fn()
    }
  });

  return {
    read,
    image,
    controller,
    frame,
    windows,
    first
  };
}

for (const platform of [
  "win32",
  "darwin"
]) {
  test(`${platform} 选窗结果未到时首次方向微调从当前屏的实际鼠标像素开始`, async t => {
    const {
      read, image, controller, windows, first
    } = setup(t, platform);

    image.bytes.writeUInt32BE(150, 16);
    image.bytes.writeUInt32BE(120, 20);
    await withWindows(true, [], controller.signal, Promise.resolve([
      image
    ]), undefined, first);
    const result = await capture.frame();

    t.after(() => {
      URL.revokeObjectURL(result.source);
    });
    assert.ok(result.pendingHints);
    assert.equal(result.windows, undefined);
    assert.deepEqual(moveCursor(result.cursor, "right", 150, 120), {
      x: 24,
      y: 30
    });
    read.resolve(windows);
    const hints = await result.pendingHints;

    assert.deepEqual(hints.cursor, result.cursor);
  });

  test(`${platform} 首帧在窗口列表之前送达，晚到的快照不包含截图浮层`, async t => {
    const {
      read, image, controller, windows, first
    } = setup(t, platform);

    await withWindows(true, [], controller.signal, Promise.resolve([
      image
    ]), undefined, first);
    const result = await capture.frame();

    t.after(() => {
      URL.revokeObjectURL(result.source);
    });
    assert.equal(result.windows, undefined);
    assert.ok(result.pendingHints);
    assert.equal(state.read.mock.callCount(), 1);
    assert.deepEqual(await handlers["capture:window-hints"]({
      sender: {
        id: 2
      }
    }), {});
    read.resolve(windows);
    assert.deepEqual(await result.pendingHints, {
      windows: [
        target
      ],
      cursor: {
        x: 15,
        y: 20
      }
    });
    assert.equal(withWindows.pending(image), undefined);
    assert.deepEqual(image.windows, [
      target
    ]);
  });
}

test("Windows 在窗口列表传回前刷新隐藏浮层，仍排除原先可见的截图窗口", async t => {
  const {
    read, image, controller, windows, first
  } = setup(t, "win32");

  await withWindows(true, [], controller.signal, Promise.resolve([
    image
  ]), undefined, first);
  const result = await capture.frame();

  URL.revokeObjectURL(result.source);
  const [
    overlay
  ] = first.getOverlays();

  overlay.isVisible = () => {
    return false;
  };

  read.resolve(windows);
  const hints = await result.pendingHints;

  assert.deepEqual(hints.windows, [
    target
  ]);
});

test("未开启自动选窗或指针在别屏时首帧不额外指定取点位置", async t => {
  const {
    read, image, controller, first
  } = setup(t, "win32");

  const disabled = await capture.frame();

  URL.revokeObjectURL(disabled.source);
  assert.equal(disabled.cursor, undefined);
  assert.equal(disabled.pendingHints, undefined);
  image.display.bounds = {
    ...bounds,
    x: -bounds.width
  };
  await withWindows(true, [], controller.signal, Promise.resolve([
    image
  ]), undefined, first);
  const other = await capture.frame();

  URL.revokeObjectURL(other.source);
  assert.ok(other.pendingHints);
  assert.equal(other.cursor, undefined);
  read.resolve(Buffer.alloc(0));
  assert.deepEqual(await other.pendingHints, {});
});

for (const abort of [
  true,
  false
]) {
  test(`${abort ? "取消" : "刷新"}后不再发送旧帧窗口列表`, async t => {
    const {
      read, image, controller, frame, windows, first
    } = setup(t, "win32");

    await withWindows(true, [], controller.signal, Promise.resolve([
      image
    ]), undefined, first);
    const pending = handlers["capture:window-hints"]({
      sender: {
        id: 1
      }
    });

    if (abort) {
      controller.abort();
    } else {
      frame.image = {
        ...image
      };
    }

    read.resolve(windows);
    assert.deepEqual(await pending, {});
    assert.equal(frame.image.windows, undefined);
  });
}

test("原生取屏失败时不等待旧窗口枚举，回退只采纳新的边界", async t => {
  const {
    read, image, controller, windows, first
  } = setup(t, "darwin");

  const finished = await withWindows(true, [], controller.signal, Promise.resolve(undefined), undefined, first);

  assert.equal(finished, undefined);
  assert.ok(state.read.mock.calls[0].arguments[0].aborted);

  state.read = async () => {
    return windows;
  };

  await withWindows(true, [], controller.signal, Promise.resolve([
    image
  ]), undefined, first);
  await withWindows.pending(image);
  read.resolve(Buffer.alloc(0));
  assert.deepEqual(image.windows, [
    target
  ]);
});

test("窗口列表迟到时按原点击位置选窗，超时后仅在提供备选区域时选取", async t => {
  const select = t.mock.fn();

  Object.defineProperty(globalThis, "window", {
    value: new EventTarget(),
    configurable: true
  });
  t.after(() => {
    delete globalThis.window;
  });
  const pending = Promise.withResolvers();

  pendingWindow(pending.promise, {
    x: 20,
    y: 10
  }, select, bounds);
  assert.equal(select.mock.callCount(), 0);
  pending.resolve({
    windows: [
      target
    ],
    cursor: {
      x: 80,
      y: 60
    }
  });
  await pending.promise;
  pendingWindow(Promise.resolve({}), undefined, select, bounds);
  pendingWindow(Promise.resolve({}), undefined, select);
  await Promise.resolve();
  assert.deepEqual(select.mock.calls.map(call => {
    return call.arguments[0];
  }), [
    target,
    bounds
  ]);
});

test("下一次拖动、按键、失焦或卸载都能取消迟到的单击", async t => {
  Object.defineProperty(globalThis, "window", {
    value: new EventTarget(),
    configurable: true
  });
  t.after(() => {
    delete globalThis.window;
  });
  const pending = Promise.withResolvers();

  const select = t.mock.fn();

  for (const type of [
    "pointerdown",
    "keydown",
    "blur"
  ]) {
    pendingWindow(pending.promise, undefined, select, bounds);
    window.dispatchEvent(new Event(type));
  }

  const cancel = pendingWindow(pending.promise, undefined, select, bounds);

  cancel();
  pending.resolve({
    windows: [
      target
    ],
    cursor: {
      x: 15,
      y: 20
    }
  });
  await pending.promise;
  assert.equal(select.mock.callCount(), 0);
});
