import assert from "node:assert/strict";
import {
  existsSync,
  mkdtempSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync
} from "node:fs";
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
import {
  setImmediate
} from "node:timers/promises";

const fake = "data:text/javascript,export const app = {}, dialog = {}, session = {}";

const loader = registerHooks({
  resolve(name, context, next) {
    return name === "electron" ? {
      shortCircuit: true,
      url: fake
    } : next(name, context);
  }
});

const {
  app, dialog, session
} = await import(fake);

const {
  default: registerReset
} = await import("@/app/main/reset/registerReset");

const {
  default: startAfterReset
} = await import("@/app/main/reset/startAfterReset");

loader.deregister();

function setup(t) {
  const root = mkdtempSync(join(tmpdir(), "deskhub-reset-"));

  t.after(() => {
    rmSync(root, {
      recursive: true,
      force: true
    });
  });
  const profile = {
    clearData: t.mock.fn(),
    clearStorageData: t.mock.fn(),
    clearCache: t.mock.fn(),
    clearCodeCaches: t.mock.fn(),
    clearAuthCache: t.mock.fn()
  };

  session.defaultSession = profile;
  dialog.showMessageBox = t.mock.fn(() => {
    return {
      response: 1
    };
  });

  app.getPath = name => {
    assert.equal(name, "userData");

    return root;
  };

  app.isPackaged = false;
  app.relaunch = t.mock.fn();
  app.quit = t.mock.fn();
  const frame = {};

  let request;

  const web = {
    mainFrame: frame,
    ipc: {
      handle(name, callback) {
        assert.equal(name, "settings:reset");
        request = callback;
      }
    }
  };

  registerReset({
    isDestroyed: () => {
      return false;
    },
    webContents: web
  });
  const event = {
    sender: web,
    senderFrame: frame
  };

  return {
    root,
    request,
    event,
    profile
  };
}

test("只接受主窗口顶层的明确选择，重启安排失败后不会遗留删除请求", async t => {
  const {
    root, request, event, profile
  } = setup(t);

  assert.throws(() => {
    request({
      ...event,
      sender: {}
    }, true);
  });
  assert.throws(() => {
    request({
      ...event,
      senderFrame: {}
    }, true);
  });

  for (const value of [
    undefined,
    null,
    "false",
    1,
    {
      clearPets: true
    }
  ]) {
    assert.throws(() => {
      request(event, value);
    });
  }

  assert.equal(app.relaunch.mock.callCount(), 0);
  app.relaunch.mock.mockImplementationOnce(() => {
    throw new Error("启动失败");
  });
  assert.throws(() => {
    request(event, true);
  }, /启动失败/u);
  assert.deepEqual(readdirSync(root), []);
  writeFileSync(join(root, "settings.json"), "{}");
  writeFileSync(join(root, ".deskhub-reset.json"), "{\"clearPets\":\"false\"}");
  const start = t.mock.fn();

  await startAfterReset(Promise.resolve(), start);
  assert.equal(start.mock.callCount(), 1);
  assert.equal(profile.clearData.mock.callCount(), 0);
  assert.ok(existsSync(join(root, "settings.json")));
  assert.equal(app.quit.mock.callCount(), 0);
});

test("重启前不删除数据，启动前清除退出时写回的内容和登录项，宠物按选择保留", async t => {
  const {
    root, request, event, profile
  } = setup(t);

  t.mock.property(process, "argv", [
    process.execPath,
    "--desk-hub-login",
    "--lang=zh-CN"
  ]);
  t.mock.property(process, "platform", "win32");
  app.isPackaged = true;
  let openAtLogin = true;

  app.getLoginItemSettings = () => {
    return {
      openAtLogin
    };
  };

  app.setLoginItemSettings = settings => {
    assert.deepEqual(settings.args, [
      "--desk-hub-login"
    ]);
    ({
      openAtLogin
    } = settings);
  };

  app.clearRecentDocuments = t.mock.fn();
  const folder = join(root, "resources", "pets");

  mkdirSync(folder, {
    recursive: true
  });
  writeFileSync(join(folder, "data.json"), "{}");
  writeFileSync(join(root, "settings.json"), "{}");
  request(event, false);
  assert.throws(() => {
    request(event, true);
  });
  assert.equal(app.relaunch.mock.callCount(), 1);
  assert.deepEqual(app.relaunch.mock.calls[0].arguments[0].args, [
    "--lang=zh-CN"
  ]);
  await setImmediate();
  assert.equal(app.quit.mock.callCount(), 1);
  assert.ok(existsSync(join(root, "settings.json")));
  writeFileSync(join(root, "onboarding.json"), "{}");

  const log = join(root, "Local Storage", "leveldb");

  mkdirSync(log, {
    recursive: true
  });
  writeFileSync(join(log, "000003.log"), "已删除的本地偏好");
  const start = t.mock.fn(() => {
    assert.equal(openAtLogin, false);
    assert.deepEqual(readdirSync(root), [
      "resources"
    ]);
    assert.ok(existsSync(join(folder, "data.json")));
  });

  const ready = Promise.withResolvers();

  const pending = startAfterReset(ready.promise, start);

  assert.ok(!existsSync(log));
  assert.equal(profile.clearData.mock.callCount(), 0);
  assert.equal(start.mock.callCount(), 0);
  ready.resolve();
  await pending;
  await startAfterReset(Promise.resolve(), start);
  assert.equal(start.mock.callCount(), 2);
  assert.equal(profile.clearData.mock.callCount(), 1);
  assert.equal(profile.clearCodeCaches.mock.callCount(), 1);
  assert.equal(profile.clearAuthCache.mock.callCount(), 1);
  assert.equal(app.clearRecentDocuments.mock.callCount(), 1);
});

test("兼容版会清理本地存储和缓存，失败时不启动业务，下次启动完成清空宠物", async t => {
  const {
    root, request, event, profile
  } = setup(t);

  delete profile.clearData;
  const folder = join(root, "modules", "pets");

  mkdirSync(folder, {
    recursive: true
  });
  writeFileSync(join(folder, "data.json"), "{}");
  request(event, true);
  await setImmediate();
  const start = t.mock.fn();

  t.mock.method(console, "error", () => {
    return undefined;
  });
  profile.clearCache.mock.mockImplementationOnce(() => {
    throw new Error("文件占用");
  });
  await startAfterReset(Promise.resolve(), start);
  assert.equal(dialog.showMessageBox.mock.callCount(), 1);
  assert.equal(start.mock.callCount(), 0);
  assert.ok(existsSync(join(folder, "data.json")));
  await startAfterReset(Promise.resolve(), start);
  assert.equal(start.mock.callCount(), 1);
  assert.equal(profile.clearStorageData.mock.callCount(), 2);
  assert.equal(profile.clearCache.mock.callCount(), 2);
  assert.deepEqual(readdirSync(root), []);
});
