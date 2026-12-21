import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import createSelection from "@/modules/screenshot/main/screens/createSelection";

// 只模拟 Electron 消息通道，保留选区校验和按显示器交接首帧的完整流程。
const fake = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const ipcMain = new EventEmitter();
  ipcMain.handle = (key, handler) => { ipcMain[key] = handler; };
  export const desktopCapturer = {}, screen = {};
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    return id === "electron" ? {
      url: fake,
      shortCircuit: true
    } : next(id, context);
  }
});

const {
  default: registerScroll
} = await import("@/modules/scroll/main");

loader.deregister();
const {
  ipcMain
} = await import(fake);

test("滚动采集只接受主窗口启动和当前浮层的合法选区", async t => {
  const main = {
    webContents: {
      id: 1
    }
  };

  const session = {
    scroll: false
  };

  const frame = {
    displayId: 22,
    ready: false
  };

  const close = t.mock.fn();

  const selection = createSelection({
    frame: id => {
      return id === 5 ? frame : undefined;
    },
    finish: close
  }, session);

  const start = t.mock.fn();

  registerScroll(main, t.mock.fn(), {
    startScroll: start,
    selectRegion: selection.select
  });
  const overlay = {
    sender: {
      id: 5
    }
  };

  const host = {
    sender: main.webContents
  };

  assert.throws(() => {
    ipcMain["capture:scroll"](overlay);
  }, /截图窗口无效/u);
  ipcMain["capture:scroll"](host);
  assert.equal(start.mock.callCount(), 1);

  const box = {
    x: 10,
    y: 20,
    width: 80,
    height: 120
  };

  const submit = (event, region) => {
    ipcMain.emit("capture:region", event, region);
  };

  submit(overlay, box);
  frame.ready = true;
  submit(overlay, box);
  session.scroll = true;
  submit(host, box);
  frame.ready = false;
  submit(overlay, box);
  frame.ready = true;

  for (const invalid of [
    {
      x: -1
    },
    {
      width: 79
    },
    {
      height: 119
    },
    {
      y: 20.5
    }
  ]) {
    submit(overlay, {
      ...box,
      ...invalid
    });
  }

  assert.equal(close.mock.callCount(), 0);
  submit(overlay, box);
  assert.equal(close.mock.callCount(), 1);

  const frames = [
    11,
    22
  ].map(id => {
    return {
      display: {
        id
      }
    };
  });

  const pending = Promise.resolve(frames);

  const run = t.mock.fn();

  const {
    signal
  } = new AbortController();

  await selection.finish(pending, run, AbortSignal.abort());
  assert.equal(run.mock.callCount(), 0);
  await selection.finish(pending, run, signal);
  assert.deepEqual(run.mock.calls[0].arguments, [
    frames[1],
    box,
    signal
  ]);

  selection.reset();
  await selection.finish(pending, run, signal);
  assert.equal(run.mock.callCount(), 1);
});
