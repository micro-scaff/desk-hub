import sharp from "sharp";

import assert from "node:assert/strict";
import {
  mkdtemp,
  rm
} from "node:fs/promises";
import {
  registerHooks
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

// 只替换窗口和系统接口，使用实际截图 IPC、输出归档、识别工具开关。
const fake = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const handlers = {};
  export const ipcMain = new EventEmitter(), app = new EventEmitter();
  ipcMain.handle = (channel, fn) => { handlers[channel] = fn; };
  export const BrowserWindow = { fromWebContents: () => ({}) };
  export const clipboard = {}, dialog = {}, nativeImage = {}, utilityProcess = {};
  export const screen = {}, desktopCapturer = {}, systemPreferences = {}, shell = {};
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
  default: registerActions
} = await import("@/modules/screenshot/main/registerActions");

const {
  registerVision
} = await import("@/app/main/vision");

loader.deregister();
const {
  handlers, ipcMain, app, dialog, screen
} = await import(fake);

test("截图只传递已确认的选区成图，提取文字在浮层加载和完成时均检查开关", async t => {
  const root = await mkdtemp(join(tmpdir(), "deskhub-ocr-"));

  t.after(async () => {
    app.emit("will-quit");
    await rm(root, {
      recursive: true,
      force: true
    });
  });

  app.getPath = () => {
    return root;
  };

  app.getAppPath = app.getPath;

  const event = {
    sender: {
      id: 7
    }
  };

  const main = {
    isDestroyed: () => {
      return false;
    },
    webContents: {
      id: 1,
      send: t.mock.fn()
    }
  };

  const image = sharp({
    create: {
      width: 32,
      height: 32,
      channels: 3,
      background: "white"
    }
  });

  const rectangle = {
    x: 8,
    y: 8,
    width: 16,
    height: 16
  };

  const frame = {
    ready: true,
    window: {
      focus: t.mock.fn(),
      isDestroyed: () => {
        return false;
      },
      webContents: {
        send: t.mock.fn()
      }
    },
    image: {
      display: {
        bounds: {
          x: -16,
          y: 0,
          width: 16,
          height: 16
        }
      },
      windows: [
        rectangle
      ],
      bytes: await image.clone().png().toBuffer(),
      mime: "image/png"
    }
  };

  const crop = await image.extract({
    left: 8,
    top: 8,
    width: 16,
    height: 16
  }).png().toBuffer();

  const extract = t.mock.fn();

  let enabled = false;

  const canExtract = () => {
    return enabled;
  };

  const second = {
    sender: {
      id: 8
    }
  };

  const finish = t.mock.fn();

  screen.getCursorScreenPoint = () => {
    return {
      x: -9,
      y: 6
    };
  };

  registerVision(canExtract);
  registerActions({
    host: {
      getMainWindow: () => {
        return main;
      },
      canExtract,
      onExtractText: extract
    },
    overlays: {
      frame: id => {
        return id === event.sender.id || id === second.sender.id ? frame : undefined;
      },
      finish
    },
    waitForActivation: t.mock.fn(),
    session: {
      scroll: false,
      hideMainWindow: false
    },
    plan: {
      initial: t.mock.fn()
    }
  });

  const disabledFrame = await handlers["capture:frame"](event);

  assert.deepEqual(disabledFrame.cursor, {
    x: 14,
    y: 12
  });
  assert.deepEqual(disabledFrame.windows, [
    rectangle
  ]);
  assert.equal(disabledFrame.canExtract, false);
  await assert.rejects(handlers["ocr:recognize"](event, crop), /工具已停用/u);

  enabled = true;
  const enabledFrame = await handlers["capture:frame"](event);

  assert.equal(enabledFrame.canExtract, true);

  // 另一屏空白处退出时，交还最近确认的选区所在窗口，主窗口不能冒充浮层。
  ipcMain.emit("capture:selected", event);
  ipcMain.emit("capture:close-empty", {
    sender: main.webContents
  });
  assert.equal(frame.window.webContents.send.mock.callCount(), 0);
  ipcMain.emit("capture:close-empty", second);
  assert.deepEqual(frame.window.webContents.send.mock.calls[0].arguments, [
    "capture:backup"
  ]);
  assert.equal(finish.mock.callCount(), 0);
  enabled = false;
  ipcMain.emit("capture:finish", event, crop, true);
  enabled = true;
  ipcMain.emit("capture:finish", event, crop, false);
  ipcMain.emit("capture:finish", {
    sender: main.webContents
  }, crop, true);
  assert.equal(extract.mock.callCount(), 0);

  // 旧界面的请求也必须被拒绝。选择目录仍然只能由主窗口发起。
  assert.equal(handlers["output:choose"], undefined);
  await assert.rejects(handlers["output:finish"](event, "send", crop), /无效操作/u);
  await assert.rejects(handlers["output:choose-directory"](event), /主窗口/u);

  dialog.showOpenDialog = async (owner, options) => {
    assert.equal(owner, main);
    assert.deepEqual(options.properties, [
      "openDirectory",
      "createDirectory"
    ]);

    return {
      canceled: false,
      filePaths: [
        root
      ]
    };
  };

  const prefs = await handlers["output:choose-directory"]({
    sender: main.webContents
  });

  assert.equal(prefs.directory, root);
  assert.equal(await handlers["output:finish"](event, "extract", crop), true);
  ipcMain.emit("capture:finish", event, crop, true);
  assert.equal(extract.mock.callCount(), 1);
  assert.deepEqual(extract.mock.calls[0].arguments, [
    crop
  ]);
  const [
    item
  ] = await handlers["output:history"]({
    sender: main.webContents
  });

  assert.equal(item.width, 16);
  assert.equal(item.saved, false);
});
