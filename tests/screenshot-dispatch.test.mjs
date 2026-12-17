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
  app.pictures = path.join(root, "本机图片");
  config.open(root);

  return root;
}

test("首次快存直接写入系统图片目录下的 desk-hub，删除后重新创建", async t => {
  await setup(t);
  const owner = win("main");

  const dir = path.join(app.pictures, "desk-hub");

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
  const folder = path.join(app.pictures, "desk-hub");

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
  assert.equal(shell.opened, path.join(app.pictures, "desk-hub"));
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
