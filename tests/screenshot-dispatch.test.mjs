import assert from "node:assert/strict";
import fs from "node:fs/promises";
import module from "node:module";
import os from "node:os";
import path from "node:path";
import test from "node:test";

import config from "@/modules/screenshot/main/output/config";
import sharedImages from "@/modules/screenshot/main/output/sharedImages";

// 同时替换 Electron 和进程启动接口。所有对话框及子进程事件都来自本测试。
const fake = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const calls = [];
  export const dialog = {
    showOpenDialog: () => ({canceled:true, filePaths:[]}),
    showSaveDialog(...args) {
      dialog.onOpen?.(...args);
      if (dialog.failure === "sync") throw new Error("同步错误");
      if (dialog.failure === "async") return Promise.reject(new Error("异步错误"));
      return {canceled:!dialog.confirm, filePath:dialog.path};
    },
    showMessageBox: () => ({response:dialog.confirm ? 1 : 0})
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
  export function spawn(command, args, options) {
    calls.push({command, args, options});
    const proc = new EventEmitter();
    proc.unref = () => {};
    queueMicrotask(() => proc.emit(dialog.fail ? "error" : "spawn", new Error("启动失败")));
    return proc;
  }
`)}`;

const loader = module.registerHooks({
  resolve(specifier, context, next) {
    return (/^(?:electron|(?:node:)?child_process)$/u).test(specifier)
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
  default: sendImage
} = await import("@/modules/screenshot/main/output/sendImage");

const {
  dialog, BrowserWindow, calls, win
} = await import(fake);

loader.deregister();
const png = Buffer.from("synthetic png");

async function setup(t) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "DeskHub 中文 $&-"));

  const platform = Object.getOwnPropertyDescriptor(process, "platform");

  t.after(async () => {
    Object.defineProperty(process, "platform", platform);
    sharedImages.clear();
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
  sharedImages.open(root);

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
  config.select("directory", path.join(root, "missing"));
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

test("发送前必须确认，参数逐项替换或追加文件路径，失败立即清理临时图片", async t => {
  const root = await setup(t);

  const owner = win("overlay");

  const app = path.join(root, "图像 接收.exe");

  const outbox = path.join(root, "outbox");

  const option = "--描述=图像 测试 & 1";

  config.select("application", app);
  config.update({
    args: [
      option,
      "{file}",
      "--files={file}|{file}"
    ]
  });
  assert.equal(await sendImage(owner, png), false);
  assert.equal(calls.length, 0);
  await assert.rejects(fs.readdir(outbox), /ENOENT/u);
  dialog.confirm = true;
  assert.equal(await sendImage(owner, png), true);
  const sent = calls.at(0);

  assert.equal(sent.command, app);
  assert.equal(sent.options.shell, false);
  const file = sent.args.at(1);

  assert.equal(path.dirname(file), outbox);
  assert.equal(sent.args[0], option);
  assert.equal(sent.args[2], `--files=${file}|${file}`);
  assert.equal(sent.args.length, 3);
  assert.deepEqual(await fs.readFile(file), png);
  sharedImages.clear();
  dialog.fail = true;
  config.update({
    args: [
      option
    ]
  });
  await assert.rejects(sendImage(owner, png), /启动程序失败/u);
  assert.equal(calls[1].args.length, 2);
  assert.equal(calls[1].args[0], option);
  assert.ok(calls[1].args[1].startsWith(outbox));
  assert.deepEqual(await fs.readdir(outbox), []);
});
