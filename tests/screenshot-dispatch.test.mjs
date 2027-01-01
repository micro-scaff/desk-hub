/**
 * 验证截图快存、自动保存与自定义目录在多种输出方式下的行为。
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import module from "node:module";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import config from "@/modules/screenshot/main/output/config";

// 使用模拟的 Electron 窗口和对话框，避免触发系统文件选择器。
const fake = `data:text/javascript,${encodeURIComponent(`
  export const app = {
    getPath: kind => {
      if (kind !== "pictures") throw new Error("未预期的系统目录");
      return app.pictures;
    }
  };
  export const shell = {openPath: async path => {shell.opened=path;return "";}};
  export const dialog = {
    showMessageBox: async options => { dialog.warning=options; return {response:0}; },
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
  default: archiveOutput
} = await import("@/modules/screenshot/main/output/archiveOutput");

const {
  default: saveCaptured
} = await import("@/modules/screenshot/main/output/saveCaptured");

const {
  default: outputDirectory
} = await import("@/modules/screenshot/main/output/outputDirectory");

const {
  app, shell, dialog, BrowserWindow, win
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
  dialog.warning = undefined;
  app.pictures = path.join(root, "本机图片");
  config.open(root);

  return root;
}

test("首次快存直接写入系统图片目录下的 DeskHub，删除后重新创建", async t => {
  await setup(t);
  const owner = win("main");

  const dir = path.join(app.pictures, "DeskHub");

  await assert.rejects(fs.stat(dir), /ENOENT/u);
  assert.equal(await quickSave(owner, png), true);
  const files = await fs.readdir(dir);

  assert.equal(files.length, 1);
  assert.match(files[0], /^\d{14}\.png$/u);
  assert.deepEqual(await fs.readFile(path.join(dir, files[0])), png);
  await fs.rm(dir, {
    recursive: true
  });
  assert.equal(await quickSave(owner, png), true);
  const recreated = await fs.readdir(dir);

  assert.equal(recreated.length, 1);
});

test("自动保存只响应勾选操作，默认路径随系统变化，改选和恢复不影响规则", async t => {
  const root = await setup(t);

  const history = {
    add: t.mock.fn()
  };

  config.update({
    automatic: [
      "copy"
    ]
  });
  config.open(root);
  const folder = path.join(app.pictures, "DeskHub");

  assert.equal(outputDirectory.settings().directory, folder);
  await archiveOutput(history, png, "pin");
  await assert.rejects(fs.stat(folder), /ENOENT/u);
  await archiveOutput(history, png, "copy");
  const files = await fs.readdir(folder);

  assert.equal(files.length, 1);
  assert.match(files[0], /^\d{14}\.png$/u);
  assert.deepEqual(await fs.readFile(path.join(folder, files[0])), png);
  app.pictures = path.join(root, "移到新位置的图片");
  config.selectDirectory(root);
  config.open(root);
  assert.equal(outputDirectory.settings().usingDefault, false);
  assert.equal(outputDirectory.settings().directory, root);
  config.selectDirectory("");
  config.open(root);
  assert.equal(outputDirectory.settings().usingDefault, true);
  assert.deepEqual(outputDirectory.settings().automatic, [
    "copy"
  ]);
  await outputDirectory.open();
  assert.equal(shell.opened, path.join(app.pictures, "DeskHub"));
});

test("Listary 自定义目录失效回退另存为，窗口和焦点在取消、失败、成功后均恢复", async t => {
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
    assert.match(args[0].defaultPath, /^\d{14}\.png$/u);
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

test("截图完成与复制等规则同时开启时，每次实际截图输出只自动落盘一份", async t => {
  await setup(t);
  const history = {
    add: t.mock.fn()
  };

  config.update({
    automatic: [
      "capture",
      "copy",
      "pin",
      "extract"
    ]
  });
  const folder = path.join(app.pictures, "DeskHub");

  await archiveOutput(history, png, "copy", undefined, true);
  const files1 = await fs.readdir(folder);

  assert.equal(files1.length, 1);
  await archiveOutput(history, png, "pin", undefined, true);
  const files2 = await fs.readdir(folder);

  assert.equal(files2.length, 2);
  await archiveOutput(history, png, "extract", undefined, true);
  const files3 = await fs.readdir(folder);

  assert.equal(files3.length, 3);
  await archiveOutput(history, png, "save", undefined, true);
  const files4 = await fs.readdir(folder);

  assert.equal(files4.length, 4);
  assert.equal(history.add.mock.callCount(), 4);
});

test("仅开启截图完成时，主窗口导入图输出及可编辑副本不会触发自动保存", async t => {
  await setup(t);
  const history = {
    add: t.mock.fn()
  };

  config.update({
    automatic: [
      "capture"
    ]
  });
  await archiveOutput(history, png, "copy");
  await archiveOutput(history, png, "pin");
  await archiveOutput(history, png, "extract");
  await archiveOutput(history, png, "draft", "[]", true);
  await assert.rejects(fs.stat(path.join(app.pictures, "DeskHub")), /ENOENT/u);
  assert.equal(history.add.mock.callCount(), 4);
});

test("截图快存成功后不再因截图完成规则重复保存", async t => {
  await setup(t);
  config.update({
    automatic: [
      "capture"
    ]
  });
  const history = {
    add: t.mock.fn()
  };

  await quickSave(win("overlay"), png);
  await archiveOutput(history, png, "quick", undefined, true);
  const files = await fs.readdir(path.join(app.pictures, "DeskHub"));

  assert.equal(files.length, 1);
});

test("滚动成图在进入编辑器前自动保存，未完成、已取消或关闭规则时不写文件", async t => {
  await setup(t);
  const {
    signal
  } = new AbortController();

  await saveCaptured(png, true, signal);
  config.update({
    automatic: [
      "capture"
    ]
  });
  await saveCaptured(undefined, true, signal);
  await saveCaptured(png, false, signal);
  await saveCaptured(png, true, AbortSignal.abort());
  const folder = path.join(app.pictures, "DeskHub");

  await assert.rejects(fs.stat(folder), /ENOENT/u);
  await saveCaptured(png, true, signal);
  const files = await fs.readdir(folder);

  assert.equal(files.length, 1);
  assert.deepEqual(await fs.readFile(path.join(folder, files[0])), png);
});

test("自动保存失败仍记录成图并提示错误，不重新执行原输出", async t => {
  const root = await setup(t);

  const history = {
    add: t.mock.fn()
  };

  config.update({
    automatic: [
      "capture"
    ]
  });
  config.selectDirectory(path.join(root, "disconnected"));
  await archiveOutput(history, png, "copy", undefined, true);
  assert.equal(history.add.mock.callCount(), 1);
  assert.match(dialog.warning.detail, /自动保存失败/);
  dialog.warning = undefined;
  await saveCaptured(png, true, new AbortController().signal);
  assert.match(dialog.warning.message, /滚动截图已完成/);
  assert.match(dialog.warning.detail, /编辑器/);
});
