import assert from "node:assert/strict";
import {
  mkdirSync,
  mkdtempSync,
  rmSync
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
  decodeCsv,
  encodeCsv
} from "@/app/main/transfer/csv";
import planImport from "@/app/main/transfer/planImport";
import {
  defaultSettings
} from "@/settings/schema";

test("主进程保存 F2 后切换截图回调，冲突和写盘失败不注销原按键，重启仍注册 F2", async t => {
  const root = mkdtempSync(join(tmpdir(), "deskhub-shortcut-"));

  t.after(() => {
    rmSync(root, {
      recursive: true,
      force: true
    });
  });

  // 仅模拟 Electron 的键盘和窗口接口，使用真实设置服务及临时目录内的存档。
  const fake = `data:text/javascript,${encodeURIComponent(`
    import { EventEmitter } from "node:events";
    export const app = new EventEmitter();
    export const handlers = {};
    export const ipcMain = { handle(name, fn) { handlers[name] = fn; } };
    export const active = new Map();
    export const blocked = new Set(["F2"]);
    export const globalShortcut = {
      register(key, callback) {
        if (blocked.has(key) || active.has(key)) return false;
        active.set(key, callback);
        return true;
      },
      unregister(key) { active.delete(key); },
      unregisterAll() { active.clear(); }
    };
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
    loader.deregister();
  });

  const {
    app, handlers, active, blocked, globalShortcut
  } = await import(fake);

  app.getPath = () => {
    return root;
  };

  const {
    registerSettings
  } = await import("@/app/main/settings");

  const register = t.mock.method(globalShortcut, "register");

  const capture = t.mock.fn();

  const changed = t.mock.fn();

  const service = registerSettings(capture, changed, t.mock.fn());

  const initial = defaultSettings(process.platform === "darwin").shortcut;

  function save(shortcut) {
    return handlers["settings:save"]({}, {
      ...service.getSettings(),
      shortcut
    });
  }

  function check(key) {
    assert.equal(active.size, 1);
    assert.equal(active.get(key), capture);
    assert.equal(service.getSettings().shortcut, key);
    assert.equal(handlers["shortcut:available"](), true);
  }

  check(initial);
  assert.throws(() => {
    save("F2");
  }, /快捷键已被占用/);
  check(initial);
  assert.equal(changed.mock.callCount(), 1);
  blocked.clear();
  assert.equal(save("F2").shortcut, "F2");
  check("F2");
  assert.equal(register.mock.calls.at(-1).arguments[0], "F2");
  active.get("F2")();
  assert.equal(capture.mock.callCount(), 1);

  // 占用临时文件路径，使新快捷键已注册，但写入新设置失败。
  mkdirSync(join(root, "settings.json.tmp"));
  assert.throws(() => {
    save("Control+Shift+P");
  });
  assert.equal(register.mock.calls.at(-1).arguments[0], "Control+Shift+P");
  check("F2");
  assert.equal(changed.mock.callCount(), 2);

  app.emit("will-quit");
  assert.equal(active.size, 0);
  const restarted = t.mock.fn();

  const loaded = registerSettings(restarted, t.mock.fn(), t.mock.fn());

  assert.equal(loaded.getSettings().shortcut, "F2");
  active.get("F2")();
  assert.equal(restarted.mock.callCount(), 1);
  assert.equal(capture.mock.callCount(), 1);
});

function snapshot(mac, shortcut = defaultSettings(mac).shortcut) {
  return {
    settings: {
      ...defaultSettings(mac),
      shortcut
    },
    tasks: [],
    notes: [],
    calendar: [],
    pets: null
  };
}

test("单键 F2 可在 macOS 和 Windows 之间双向迁移", () => {
  for (const mac of [
    true,
    false
  ]) {
    const incoming = decodeCsv(encodeCsv(snapshot(!mac, "F2")));

    const plan = planImport(snapshot(mac), incoming, "F2.csv", mac);

    assert.equal(incoming.settings.shortcut, "F2");
    assert.equal(plan.preview.shortcutKept, false);
    assert.equal(plan.next.settings.shortcut, "F2");
  }
});

test("Mac 导出的 Fn+2 在另一台 Mac 上恢复，在 Windows 上保留本机 F2", () => {
  const file = decodeCsv(encodeCsv(snapshot(true, "Fn+2")));

  const mac = planImport(snapshot(true, "F2"), file, "Fn.csv", true);

  const windows = planImport(snapshot(false, "F2"), file, "Fn.csv", false);

  assert.equal(file.settings.shortcut, "Fn+2");
  assert.equal(mac.preview.shortcutKept, false);
  assert.equal(mac.next.settings.shortcut, "Fn+2");
  assert.equal(windows.preview.shortcutKept, true);
  assert.equal(windows.next.settings.shortcut, "F2");
});

test("CSV 保留来源系统的专用组合键，目标系统不支持时保留本机 F2", () => {
  for (const mac of [
    true,
    false
  ]) {
    const shortcut = mac ? "Command+Shift+2" : "Super+Shift+S";

    const file = decodeCsv(encodeCsv(snapshot(mac, shortcut)));

    const plan = planImport(snapshot(!mac, "F2"), file, "迁移.csv", !mac);

    assert.equal(file.settings.shortcut, shortcut);
    assert.equal(plan.preview.shortcutKept, true);
    assert.equal(plan.next.settings.shortcut, "F2");
  }
});
