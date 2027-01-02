/**
 * 在不提供系统快捷键接口的环境中验证录屏控制条及不同录制模式下的主窗可见性。
 */
import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";
import {
  setImmediate
} from "node:timers/promises";

import prepareCapture from "@/modules/screen-recorder/services/prepareCapture";

// 只模拟创建悬浮窗口需要的 Electron 能力，避免测试碰到系统桌面。
const electron = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const app = new EventEmitter();
  export const powerSaveBlocker = {};
  export const sources = {clear() {}};
  export default () => sources;
  export const screen = {
    getCursorScreenPoint: () => ({ x: 0, y: 0 }),
    getDisplayNearestPoint: () => ({ workArea: { x: 0, y: 0, width: 1280 } })
  };
  export class BrowserWindow extends EventEmitter {
    webContents = Object.assign(new EventEmitter(), {
      ipc: Object.assign(new EventEmitter(), {handle() {}})
    });
    setContentProtection() {}
    setAlwaysOnTop() {}
    setVisibleOnAllWorkspaces() {}
    hide() { this.visible = false; }
    showInactive() { this.visible = true; }
    isDestroyed() { return Boolean(this.closed); }
    destroy() {
      this.closed = true;
      this.emit("closed");
    }
  }
`)}`;

const hooks = registerHooks({
  resolve(specifier, context, next) {
    if ([
      "./media",
      "./monitor",
      "./appAudio"
    ].includes(specifier)) {
      return {
        shortCircuit: true,
        url: "data:text/javascript,export default () => () => {}"
      };
    }

    return specifier === "electron" || specifier === "./registerSources" ? {
      shortCircuit: true,
      url: electron
    } : next(specifier, context);
  }
});

const {
  default: controls
} = await import("@/modules/screen-recorder/main/controls");

const {
  default: guardExit
} = await import("@/modules/screen-recorder/main/guardExit");

const {
  default: registerRecorder
} = await import("@/modules/screen-recorder/main");

const {
  app, powerSaveBlocker, sources
} = await import(electron);

hooks.deregister();

const bounds = {
  x: 0,
  y: 0,
  width: 1024,
  height: 768
};

/**
 * 通过真实录屏 IPC 注册入口模拟主窗口，系统来源和录制设备保持隔离。
 * @param t 测试上下文。
 * @returns 主窗口、已注册的命令和浮层加载记录。
 */
function recorder(t) {
  const handlers = new Map();

  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟原生 Electron 窗口事件。
  const main = new EventEmitter();

  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟渲染进程的导航事件。
  const web = new EventEmitter();

  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟原生 IPC 接口。
  web.ipc = new EventEmitter();
  web.ipc.handle = handlers.set.bind(handlers);
  web.setBackgroundThrottling = t.mock.fn();
  main.webContents = web;
  main.hide = t.mock.fn();
  main.show = t.mock.fn();

  main.isDestroyed = () => {
    return false;
  };

  powerSaveBlocker.start = t.mock.fn(() => {
    return 0;
  });

  powerSaveBlocker.isStarted = () => {
    return true;
  };

  powerSaveBlocker.stop = t.mock.fn();

  const loadWindow = t.mock.fn();

  const restore = t.mock.fn();

  registerRecorder(main, {
    loadWindow,
    hideExtras: () => {
      return restore;
    }
  });
  t.after(() => {
    main.emit("closed");
    app.removeAllListeners();
  });

  return {
    main,
    handlers,
    loadWindow,
    restore
  };
}

test("录屏框选只响应当前文档的一次请求，重复点击和上一页的延迟返回不改变主窗可见性", async t => {
  const {
    main, handlers, loadWindow
  } = recorder(t);

  const gate = Promise.withResolvers();

  sources.bounds = t.mock.fn(() => {
    return gate.promise;
  });
  const region = handlers.get("recorder:region");

  const request = region({}, "screen:1");

  main.webContents.emit("did-start-navigation", {
    isSameDocument: false,
    isMainFrame: true
  });
  gate.resolve(bounds);
  await setImmediate();
  assert.equal(loadWindow.mock.callCount(), 0);
  assert.equal(main.hide.mock.callCount(), 0);
  await request;
  const current = region({}, "screen:1");

  await region({}, "screen:1");
  assert.equal(main.hide.mock.callCount(), 1);
  assert.equal(main.show.mock.callCount(), 0);
  main.webContents.emit("did-start-navigation", {}, "", false, true);
  await current;
  assert.equal(main.show.mock.callCount(), 1);
});

test("仅录音保持主窗状态，录制画面才隐藏主窗并等待切换，结束后恢复", async t => {
  const {
    main, handlers
  } = recorder(t);

  main.webContents.send = t.mock.fn();
  main.webContents.isDestroyed = main.isDestroyed;

  main.isVisible = () => {
    return false;
  };

  const wait = t.mock.fn(done => {
    done();
  });

  const release = handlers.get("recorder:release");

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        recorder: {
          prepare: handlers.get("recorder:prepare").bind(undefined, {})
        }
      },
      setTimeout: wait
    }
  });
  t.after(() => {
    delete globalThis.window;
  });

  await prepareCapture({
    mode: "audio",
    hideBar: true
  });
  release();
  assert.equal(main.hide.mock.callCount(), 0);
  assert.equal(main.show.mock.callCount(), 0);
  assert.equal(wait.mock.callCount(), 0);
  assert.equal(powerSaveBlocker.stop.mock.callCount(), 1);

  await prepareCapture({
    mode: "screen",
    hideBar: true
  });
  assert.equal(main.hide.mock.callCount(), 1);
  assert.equal(main.show.mock.callCount(), 0);
  assert.equal(wait.mock.callCount(), 1);
  release();
  assert.equal(main.show.mock.callCount(), 1);
});

test("阻止系统休眠失败时恢复临时隐藏的窗口，下一次录制可以立即开始", t => {
  const {
    handlers, restore
  } = recorder(t);

  const prepare = handlers.get("recorder:prepare");

  const options = {
    audioOnly: true,
    hideExtras: true,
    hideBar: true
  };

  powerSaveBlocker.start.mock.mockImplementationOnce(() => {
    throw new Error("系统拒绝");
  });

  assert.throws(() => {
    prepare({}, options);
  }, /系统拒绝/u);
  assert.equal(restore.mock.callCount(), 1);

  prepare({}, options);
  handlers.get("recorder:release")();
  assert.equal(restore.mock.callCount(), 2);
  assert.equal(powerSaveBlocker.stop.mock.callCount(), 1);
});

test("框选浮层加载失败或渲染进程崩溃时结束等待，下一次框选仍然可用", async t => {
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  const loadWindow = t.mock.fn();

  const ui = controls({
    webContents: {
      // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Electron 窗口的 IPC。
      ipc: new EventEmitter()
    }
  }, {
    loadWindow
  }, assert.fail);

  const first = ui.overlay(bounds, true);

  const [
    window
  ] = loadWindow.mock.calls[0].arguments;

  window.webContents.emit("did-fail-load", {}, -2, "", "", true);
  assert.equal(window.isDestroyed(), true);
  assert.equal(await first, undefined);
  const next = ui.overlay(bounds, true);

  const [
    second
  ] = loadWindow.mock.calls[1].arguments;

  second.webContents.emit("render-process-gone");
  assert.equal(second.isDestroyed(), true);
  assert.equal(await next, undefined);
  const pending = ui.overlay(bounds, true);

  const [
    stalled
  ] = loadWindow.mock.calls[2].arguments;

  t.mock.timers.tick(15_000);
  assert.equal(stalled.isDestroyed(), true);
  assert.equal(await pending, undefined);
});

test("前一轮标注请求迟到，不能在下一次录制打开旧选区浮层", async t => {
  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Electron 窗口的 IPC。
  const ipc = new EventEmitter();

  const query = Promise.withResolvers();

  const loadWindow = t.mock.fn();

  const ui = controls({
    webContents: {
      ipc
    }
  }, {
    loadWindow
  }, () => {
    return query.promise;
  });

  ui.start(true);
  ipc.emit("recorder:action", {}, "draw");
  ui.stop();
  ui.start(true);
  query.resolve(bounds);
  await setImmediate();
  assert.equal(loadWindow.mock.callCount(), 0);
  ui.stop();
});

test("旧请求失败或历史删除收尾，不能撤销当前录制的退出保护", async t => {
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Electron 进程重载和 IPC。
  const webContents = new EventEmitter();

  webContents.send = t.mock.fn();
  const guard = guardExit({
    webContents,
    isDestroyed: () => {
      return false;
    }
  });

  const pending = Promise.withResolvers();

  const old = guard.start(() => {
    return pending.promise;
  });

  webContents.emit("render-process-gone");
  await guard.start(async () => {
    return "current";
  });
  const rejected = assert.rejects(old, /旧任务/u);

  pending.reject(new Error("旧任务"));
  await rejected;
  guard.end("other");
  const preventDefault = t.mock.fn();

  app.emit("before-quit", {
    preventDefault
  });
  assert.equal(preventDefault.mock.callCount(), 1);
  assert.equal(webContents.send.mock.callCount(), 1);
  app.removeAllListeners();
});

test("隐藏启动后可从主窗显示、再次隐藏和恢复控制条，停止后不再打开窗口", t => {
  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Electron 的 IPC 事件总线。
  const ipc = new EventEmitter();

  const send = t.mock.fn();

  const loadWindow = t.mock.fn();

  const ui = controls({
    webContents: {
      ipc,
      send
    }
  }, {
    loadWindow
  }, assert.fail);

  ui.start(true);
  assert.equal(loadWindow.mock.callCount(), 0);
  ipc.emit("recorder:action", {}, "restore");
  const [
    toolbar,
    page
  ] = loadWindow.mock.calls[0].arguments;

  assert.equal(page, "recordBar");
  toolbar.emit("ready-to-show");
  assert.equal(toolbar.visible, true);
  toolbar.webContents.ipc.emit("recorder:action", {}, "hide");
  assert.equal(toolbar.visible, false);
  ipc.emit("recorder:action", {}, "restore");
  assert.equal(toolbar.visible, true);
  assert.equal(loadWindow.mock.callCount(), 1);

  for (const action of [
    "pause",
    "mic",
    "stop"
  ]) {
    toolbar.webContents.ipc.emit("recorder:action", {}, action);
    assert.deepEqual(send.mock.calls.at(-1).arguments, [
      "recorder:onAction",
      action
    ]);
  }

  ui.stop();
  assert.equal(toolbar.isDestroyed(), true);
  ipc.emit("recorder:action", {}, "restore");
  assert.equal(loadWindow.mock.callCount(), 1);

  ui.start(false);
  assert.equal(loadWindow.mock.callCount(), 2);
  ui.stop();
});
