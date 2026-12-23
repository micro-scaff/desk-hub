import assert from "node:assert/strict";
import childProcess from "node:child_process";
import {
  createHash
} from "node:crypto";
import fs from "node:fs";
import https from "node:https";
import {
  registerHooks,
  syncBuiltinESMExports
} from "node:module";
import os from "node:os";
import {
  join
} from "node:path";
import {
  PassThrough
} from "node:stream";
import test from "node:test";

const electron = `data:text/javascript,${encodeURIComponent(`
  import { EventEmitter } from "node:events";
  export const app = new EventEmitter();
  export const shell = {};
  export const ipcMain = {handle(name, callback) {this[name] = callback;}};
`)}`;

const loader = registerHooks({
  resolve(id, context, next) {
    if (id === "electron") {
      return {
        url: electron,
        shortCircuit: true
      };
    }

    return next(id, context);
  }
});

const {
  app,
  ipcMain,
  shell
} = await import(electron);

const {
  default: registerUpdater
} = await import("@/app/main/updater/registerUpdater");

loader.deregister();

const base = "https://github.com/micro-scaff/desk-hub/releases";

const tag = "build-123-01234567";

const version = "1.2.0";

const name = `DeskHub-${version}-Windows-10-11.exe`;

const url = `${base}/download/${tag}/${name}`;

const body = "DeskHub";

function setup(t) {
  const root = fs.mkdtempSync(join(os.tmpdir(), "桌面 更新-"));

  const platform = Object.getOwnPropertyDescriptor(process, "platform");

  Object.defineProperty(process, "platform", {
    value: "win32"
  });
  const release = {
    draft: false,
    prerelease: false,
    name: version,
    "tag_name": tag,
    "html_url": `${base}/tag/${tag}`,
    assets: [
      {
        state: "uploaded",
        name,
        "browser_download_url": url,
        size: body.length,
        digest: `sha256:${createHash("sha256").update(body).digest("hex")}`
      }
    ]
  };

  const states = [];

  const sender = {
    mainFrame: {},
    on: t.mock.fn(),
    send(channel, value) {
      assert.equal(channel, "update:result");
      states.push(structuredClone(value));
    }
  };

  const event = {
    sender,
    senderFrame: sender.mainFrame
  };

  const window = {
    webContents: sender,
    isDestroyed: () => {
      return false;
    }
  };

  app.isPackaged = true;

  app.getPath = () => {
    return root;
  };

  app.getVersion = () => {
    return "1.1.0";
  };

  app.quit = t.mock.fn();
  shell.openExternal = t.mock.fn();
  t.mock.method(os, "release", () => {
    return "10.0.19045";
  });

  const server = {
    body
  };

  t.mock.method(https, "get", address => {
    const request = new PassThrough();

    request.setTimeout = t.mock.fn();
    queueMicrotask(() => {
      const response = new PassThrough();

      response.headers = {};
      response.statusCode = address === `${base}/latest` ? 503 : 200;
      request.emit("response", response);
      response.end(address === url ? server.body : JSON.stringify(release));
    });

    return request;
  });

  const spawn = t.mock.method(childProcess, "spawn", () => {
    const child = new PassThrough();

    child.unref = t.mock.fn();
    queueMicrotask(() => {
      if (server.failLaunch) {
        child.emit("error", new Error("启动失败"));
      } else {
        child.emit("spawn");
      }
    });

    return child;
  });

  syncBuiltinESMExports();
  t.after(() => {
    app.emit("will-quit");
    Object.defineProperty(process, "platform", platform);
    t.mock.restoreAll();
    syncBuiltinESMExports();
    fs.rmSync(root, {
      recursive: true,
      force: true
    });
  });
  registerUpdater(window);

  return {
    event,
    server,
    spawn,
    states,
    root,
    window,
    invoke(action, target = version) {
      return ipcMain[`update:${action}`](event, target);
    }
  };
}

test("Windows 主窗口可下载和重启，不接受子窗口、过期版本、重复操作或未验证的安装包", async t => {
  const {
    event, invoke, server, states, root, spawn, window
  } = setup(t);

  assert.throws(() => {
    return ipcMain["update:check"]({
      ...event,
      senderFrame: {}
    });
  }, /主窗口/);
  const info = await invoke("check");

  assert.equal(info.windows.phase, "available");
  assert.equal(JSON.stringify(info).includes(".exe"), false);
  assert.throws(() => {
    return invoke("download", "2.0.1");
  }, /确认更新/);
  assert.throws(() => {
    return ipcMain["update:download"]({
      ...event,
      sender: {}
    }, version);
  }, /主窗口/);
  await assert.rejects(invoke("install"), /下载/);
  server.body = "invalid";
  await invoke("download");
  assert.equal(states.at(-1).windows.error, "verification");
  server.body = body;
  const pending = invoke("download");

  await assert.rejects(invoke("download"), /不允许/);
  const downloading = await invoke("check");

  assert.equal(downloading.windows.phase, "downloading");
  await pending;
  assert.equal(states.at(-1).windows.phase, "ready");
  assert.equal(app.quit.mock.callCount(), 0);
  const file = join(root, "windows-update", name);

  fs.writeFileSync(file, "changed");
  await invoke("install");
  assert.equal(spawn.mock.callCount(), 0);
  assert.equal(states.at(-1).windows.error, "verification");
  await invoke("download");
  server.failLaunch = true;
  await invoke("install");
  assert.equal(app.quit.mock.callCount(), 0);
  assert.equal(states.at(-1).windows.error, "install");
  await invoke("open");
  assert.equal(shell.openExternal.mock.callCount(), 1);

  // 模拟上一次安装取消，重开后校验缓存并允许直接重试。
  app.emit("will-quit");
  registerUpdater(window);
  const resumed = await invoke("check");

  assert.equal(resumed.windows.error, "install");
  server.failLaunch = false;
  await invoke("install");
  assert.equal(spawn.mock.callCount(), 2);
  assert.equal(app.quit.mock.callCount(), 1);
  assert.equal(states.at(-1).windows.phase, "installing");

  app.emit("will-quit");

  app.getVersion = () => {
    return version;
  };

  registerUpdater(window);
  const installed = await invoke("check");

  assert.equal(installed.latest, null);
  assert.deepEqual(fs.readdirSync(join(root, "windows-update")), [
    "last-check"
  ]);
});

test("开发环境与 macOS 仅提供原有发布页，不启动 Windows 安装流程", async t => {
  const {
    invoke, spawn, window
  } = setup(t);

  app.emit("will-quit");
  app.isPackaged = false;
  registerUpdater(window);
  const dev = await invoke("check");

  assert.equal(dev.windows, undefined);
  app.emit("will-quit");
  app.isPackaged = true;
  Object.defineProperty(process, "platform", {
    value: "darwin"
  });
  registerUpdater(window);
  const mac = await invoke("check");

  assert.equal(mac.windows, undefined);
  await invoke("open");
  assert.throws(() => {
    return invoke("download");
  }, /确认更新/);
  assert.equal(spawn.mock.callCount(), 0);
});
