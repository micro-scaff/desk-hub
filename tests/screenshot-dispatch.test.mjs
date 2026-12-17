import assert from "node:assert/strict";
import fs from "node:fs/promises";
import module from "node:module";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import config from "@/modules/screenshot/main/output/config";

// 使用模拟的 Electron 窗口和对话框，避免触发系统文件选择器。
const fake = `data:text/javascript,${encodeURIComponent(`
  export const dialog = {
    showOpenDialog: () => ({canceled:true, filePaths:[]}),
    showSaveDialog(...args) {
      dialog.onOpen?.(...args);
      if (dialog.failure === "sync") throw new Error("同步错误");
      if (dialog.failure === "async") return Promise.reject(new Error("异步错误"));
      return {canceled:!dialog.confirm, filePath:dialog.path};
    }
  };
  export const BrowserWindow = {
    getAllWindows: () => BrowserWindow.windows,
    getFocusedWindow: () => BrowserWindow.windows[0]
  };
  export function win(key, visible=true) {
    const window = {
      webContents: {getURL: () => "file:///index.html?" + key + "=1"},
      isVisible: () => visible,
      hide: () => { visible=false; },
      showInactive: () => { visible=true; },
      focus: () => { window.focused=true; },
      isDestroyed: () => window.destroyed
    };
    BrowserWindow.windows.push(window);
    return window;
  }
`)}`;

const loader = module.registerHooks({
  resolve(specifier, context, next) {
    return specifier === "electron"
      ? {
        shortCircuit: true,
        url: fake
      } : next(specifier, context);
  }
});

const {
  default: hideForSave
} = await import("@/modules/screenshot/main/output/hideForSave");

const {
  default: quickSave
} = await import("@/modules/screenshot/main/output/quickSave");

const {
  dialog, BrowserWindow, win
} = await import(fake);

loader.deregister();
const png = Buffer.from("synthetic png");

async function setup(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "DeskHub 中文 $&-"));

  const platform = Object.getOwnPropertyDescriptor(process, "platform");

  t.after(async () => {
    Object.defineProperty(process, "platform", platform);
    await fs.rm(root, {
      recursive: true,
      force: true
    });
  });
  Object.defineProperty(process, "platform", {
    value: "win32"
  });
  BrowserWindow.windows = [];
  dialog.confirm = false;
  config.open(root);

  return root;
}

test("Listary 首次取消快存，目录失效回退另存为，窗口和焦点在取消、失败、成功后均恢复", async t => {
  const root = await setup(t);

  const owner = win("pin");

  const overlay = win("overlay");

  const hidden = win("overlay", false);

  const other = win("pin");

  const closed = win("overlay");

  assert.equal(hideForSave(owner), undefined);
  config.update({
    listary: true
  });
  assert.equal(hideForSave(win("main")), undefined);
  assert.equal(await quickSave(owner, png), false);
  config.selectDirectory(path.join(root, "missing"));
  dialog.path = path.join(root, "另存 文件.png");

  const save = () => {
    owner.focused = false;

    return quickSave(owner, png).finally(() => {
      assert.ok(owner.focused && owner.isVisible() && overlay.isVisible());
      assert.ok(!hidden.isVisible() && other.isVisible());
    });
  };

  dialog.onOpen = (...args) => {
    assert.equal(args.length, 1);
    assert.ok(!owner.isVisible() && !overlay.isVisible() && other.isVisible());
    closed.destroyed = true;
  };

  assert.equal(await save(), false);
  assert.equal(closed.isVisible(), false);
  await assert.rejects(fs.readFile(dialog.path), /ENOENT/u);
  dialog.failure = "sync";
  await assert.rejects(save(), /同步错误/u);
  dialog.failure = "async";
  await assert.rejects(save(), /异步错误/u);
  dialog.failure = undefined;
  dialog.confirm = true;
  assert.equal(await save(), true);
  assert.deepEqual(await fs.readFile(dialog.path), png);
});
