/**
 * 在不提供系统快捷键接口的环境中验证录屏控制条及主窗恢复入口。
 */
import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";

// 只模拟创建悬浮窗口需要的 Electron 能力，避免测试碰到系统桌面。
const electron = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const screen = {
    getCursorScreenPoint: () => ({ x: 0, y: 0 }),
    getDisplayNearestPoint: () => ({ workArea: { x: 0, y: 0, width: 1280 } })
  };
  export class BrowserWindow extends EventEmitter {
    webContents = { ipc: new EventEmitter() };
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
    return specifier === "electron" ? {
      shortCircuit: true,
      url: electron
    } : next(specifier, context);
  }
});

const {
  default: controls
} = await import("@/modules/screen-recorder/main/controls");

hooks.deregister();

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
