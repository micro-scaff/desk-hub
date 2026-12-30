import assert from "node:assert/strict";
import fs, {
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync
} from "node:fs";
import {
  registerHooks,
  syncBuiltinESMExports
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

test("收藏成功后持久化并通知主窗口，普通设置的旧数据不会覆盖收藏，写盘失败时不提交", async t => {
  const root = mkdtempSync(join(tmpdir(), "deskhub-favorites-"));

  t.after(() => {
    rmSync(root, {
      recursive: true,
      force: true
    });
  });

  // 此测试只模拟 Electron 全局快捷键，使用已有的普通组合键设置。
  writeFileSync(join(root, "settings.json"), JSON.stringify({
    shortcut: "Alt+Shift+S"
  }));

  const fake = `data:text/javascript,${encodeURIComponent(`
    export const app = { on() {} };
    export const handlers = {};
    export const ipcMain = { handle(name, fn) { handlers[name] = fn; } };
    export const globalShortcut = {};
    export const BrowserWindow = { getAllWindows() { return []; } };
  `)}`;

  const loader = registerHooks({
    resolve(specifier, context, next) {
      return specifier === "electron" ? {
        shortCircuit: true,
        url: fake
      } : next(specifier, context);
    }
  });

  t.after(() => {
    return loader.deregister();
  });
  const {
    app, handlers, globalShortcut
  } = await import(fake);

  app.getPath = () => {
    return root;
  };

  globalShortcut.register = t.mock.fn(() => {
    return false;
  });
  const {
    registerSettings
  } = await import("@/app/main/settings");

  const onChange = t.mock.fn();

  const register = () => {
    return registerSettings(t.mock.fn(), onChange, t.mock.fn());
  };

  const service = register();

  const stale = service.getSettings();

  const sender = {
    send: t.mock.fn()
  };

  const favorites = [
    "calendar",
    "notes"
  ];

  const next = service.saveFavorites({
    sender
  }, favorites);

  assert.equal(onChange.mock.calls.length, 1);
  assert.equal(globalShortcut.register.mock.calls.length, 1);
  assert.deepEqual(sender.send.mock.calls[0].arguments, [
    "settings:changed",
    next
  ]);
  assert.deepEqual(next.favorites, favorites);
  assert.throws(() => {
    service.saveFavorites({
      sender
    }, [
      "invalid"
    ]);
  }, /收藏列表无效/);

  handlers["settings:save"]({}, {
    ...stale,
    closeToTray: false
  });

  // 输入自定义主题色后直接点击侧栏展开，两次更新可能都发生在首次广播返回之前。
  handlers["settings:save"]({}, {
    appearance: {
      primaryColor: "#087E78"
    }
  });
  handlers["settings:save"]({}, {
    appearance: {
      sidebarMode: "labels"
    }
  });
  const saved = service.getSettings();

  assert.equal(saved.appearance.primaryColor, "#087E78");
  assert.equal(saved.appearance.sidebarMode, "labels");

  assert.equal(saved.closeToTray, false);
  assert.deepEqual(saved.favorites, favorites);
  assert.deepEqual(register().getSettings(), saved);
  const pending = join(root, "settings.json.tmp");

  writeFileSync(pending, "保留旧临时文件");
  handlers["settings:save"]({}, {
    closeToTray: saved.closeToTray
  });
  assert.equal(readFileSync(pending, "utf8"), "保留旧临时文件");
  t.mock.method(fs, "renameSync", () => {
    throw new Error("模拟替换失败");
  });
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });
  assert.throws(() => {
    service.saveFavorites({
      sender
    }, []);
  }, /模拟替换失败/);
  assert.deepEqual(service.getSettings(), saved);
  assert.equal(sender.send.mock.calls.length, 1);
  const persisted = readFileSync(join(root, "settings.json"), "utf8");

  assert.deepEqual(JSON.parse(persisted), saved);
  assert.deepEqual(new Set(readdirSync(root)), new Set([
    "settings.json",
    "settings.json.tmp"
  ]));
});
