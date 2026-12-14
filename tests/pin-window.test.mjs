import sharp from "sharp";

import assert from "node:assert/strict";
import {
  EventEmitter,
  once
} from "node:events";
import {
  registerHooks
} from "node:module";
import test from "node:test";

// 仅模拟窗口和消息总线，输入使用实际编码的 PNG，不访问桌面、文件或剪贴板。
const fake = `data:text/javascript,${encodeURIComponent(`
  import {EventEmitter} from "node:events";
  export const ipcMain = new EventEmitter();
  export const handlers = {};
  ipcMain.handle = (name,handler)=>{handlers[name]=handler;};
  export const Menu = {}, BrowserWindow = {}, nativeImage = {}, clipboard = {}, dialog = {};
  const bounds={x:-800,y:0,width:800,height:600};
  const display={id:5,scaleFactor:2,bounds,workArea:bounds};
  export const screen={getAllDisplays:()=>[display],getDisplayMatching:()=>display};
`)}`;

const loader = registerHooks({
  resolve(specifier, context, next) {
    return specifier === "electron" ? {
      shortCircuit: true,
      url: fake
    } : next(specifier, context);
  }
});

const {
  registerPins
} = await import("@/modules/screenshot/main/pin");

loader.deregister();
const {
  ipcMain, handlers
} = await import(fake);

const box = {
  x: 80,
  y: 20,
  width: 400,
  height: 200
};

const png = await sharp({
  create: {
    width: 400,
    height: 200,
    channels: 3,
    background: "red"
  }
}).
    png().
    toBuffer();

function fixtures(t) {
  const sender = {
    id: 2,
    isDestroyed: () => {
      return false;
    }
  };

  const frame = {
    displayId: 5,
    ready: true
  };

  const finish = t.mock.fn();

  registerPins({
    create: bounds => {
      // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Electron 的窗口事件。
      const win = new EventEmitter();

      // eslint-disable-next-line unicorn/prefer-event-target -- 模拟独立渲染进程的生命周期。
      const contents = new EventEmitter();

      contents.id = 3;

      contents.isDestroyed = () => {
        return Boolean(win.closed);
      };

      win.webContents = contents;

      win.getBounds = () => {
        return bounds;
      };

      win.isDestroyed = contents.isDestroyed;
      win.setAlwaysOnTop = t.mock.fn();
      win.setVisibleOnAllWorkspaces = t.mock.fn();
      win.setSkipTaskbar = t.mock.fn();
      win.setPosition = t.mock.fn();
      win.show = t.mock.fn();

      win.destroy = () => {
        win.closed = true;
        win.emit("closed");
      };

      win.close = win.destroy;
      ipcMain.emit("created", win);

      return win;
    },
    getMainWindow: t.mock.fn(() => {
      return {};
    }),
    frame: id => {
      return (id === sender.id ? frame : undefined);
    },
    finish
  });
  t.after(() => {
    assert.equal(ipcMain.listenerCount("pin:ready"), 0);
    ipcMain.removeAllListeners();
  });
  const created = once(ipcMain, "created");

  const opened = handlers["pin:create"]({
    sender
  }, png, box);

  return {
    opened,
    created,
    finish,
    sender
  };
}

test("贴图仅接收自己的图片，成功解码后才结束原选区，关闭后不能继续操作", async t => {
  const {
    opened, created, finish, sender
  } = fixtures(t);

  const [
    win
  ] = await created;

  const self = {
    sender: win.webContents
  };

  assert.deepEqual(win.getBounds(), {
    x: -760,
    y: 10,
    width: 200,
    height: 100
  });
  assert.throws(() => {
    return handlers["pin:image"]({
      sender
    });
  }, /失效/u);
  assert.equal(handlers["pin:image"](self), png);
  assert.equal(handlers["pin:image"](self), png, "贴图页面重新加载时应能再次读取原图");
  await assert.rejects(handlers["pin:create"](self, png, box), /截图窗口/u);
  ipcMain.emit("pin:ready", {
    sender
  }, true);
  assert.equal(finish.mock.callCount(), 0);
  ipcMain.emit("pin:ready", self, true);
  await opened;
  assert.equal(win.show.mock.callCount(), 1);
  assert.equal(finish.mock.callCount(), 1);
  ipcMain.emit("pin:move", self, 20, 30);
  assert.equal(win.setPosition.mock.callCount(), 1);
  ipcMain.emit("pin:close", self);
  assert.ok(win.closed);
  assert.throws(() => {
    return handlers["pin:image"](self);
  }, /失效/u);
  ipcMain.emit("pin:move", self, 40, 50);
  assert.equal(win.setPosition.mock.callCount(), 1);
});

test("贴图加载失败时清理临时窗口，原来的标注仍可重试", async t => {
  const {
    opened, created, finish
  } = fixtures(t);

  const [
    win
  ] = await created;

  win.webContents.emit("did-fail-load");
  await assert.rejects(opened, /贴图加载失败/u);
  assert.ok(win.closed);
  assert.equal(finish.mock.callCount(), 0);
  assert.equal(win.show.mock.callCount(), 0);
});
