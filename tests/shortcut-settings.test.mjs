/**
 * 验证截图与刷新快捷键的注册、冲突处理和跨平台设置迁移。
 */
/* eslint-disable no-await-in-loop -- 逐项读写工作簿，限制内存占用并按顺序验证存档。 */
import assert from "node:assert/strict";
import {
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
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";
import {
  defaultSettings,
  patchSettings,
  parseSettings
} from "@/settings/schema";

test("Windows 默认只注册 Alt + F1，刷新键保存后同步给浮层，冲突和写盘失败不影响原按键", async t => {
  t.mock.property(process, "platform", "win32");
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
    export const windows = [];
    export const BrowserWindow = { getAllWindows() { return windows; } };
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
    app, handlers, active, blocked, globalShortcut, windows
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

  const initial = "Alt+F1";

  function save(shortcut, refreshShortcut = service.getSettings().refreshShortcut) {
    return handlers["settings:save"]({}, {
      ...service.getSettings(),
      shortcut,
      refreshShortcut
    });
  }

  function check(key) {
    assert.equal(active.size, 1);
    assert.equal(active.get(key), capture);
    assert.equal(service.getSettings().shortcut, key);
    assert.equal(handlers["shortcut:available"](), true);
  }

  check(initial);
  assert.equal(register.mock.callCount(), 1);
  assert.equal(active.has("F1"), false);
  assert.equal(active.has("Alt+1"), false);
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
  const send = t.mock.fn();

  windows.push({
    webContents: {
      send
    }
  });
  const attempts = register.mock.callCount();

  const saved = save("F2", "Shift+Alt+R");

  assert.equal(saved.refreshShortcut, "Alt+Shift+R");
  assert.deepEqual(send.mock.calls[0].arguments, [
    "settings:changed",
    saved
  ]);
  assert.throws(() => {
    save("F2", "F2");
  }, /快捷键/);
  assert.throws(() => {
    save("Shift+Alt+R");
  }, /快捷键/);
  assert.throws(() => {
    save("F2", "Up");
  }, /快捷键/);
  check("F2");
  assert.equal(register.mock.callCount(), attempts);
  assert.equal(send.mock.callCount(), 1);

  // 暂时让用户目录指向普通文件，使新快捷键已注册，但写入新设置失败。
  const {
    getPath
  } = app;

  app.getPath = () => {
    return join(root, "settings.json");
  };

  assert.throws(() => {
    save("F2", "F5");
  }, /ENOTDIR|EEXIST/u);
  assert.equal(service.getSettings().refreshShortcut, "Alt+Shift+R");
  assert.throws(() => {
    save("Control+Shift+P");
  }, /ENOTDIR|EEXIST/u);
  app.getPath = getPath;
  assert.equal(register.mock.calls.at(-1).arguments[0], "Control+Shift+P");
  check("F2");
  assert.equal(changed.mock.callCount(), 3);
  app.emit("will-quit");
  assert.equal(active.size, 0);
  const restarted = t.mock.fn();

  const loaded = registerSettings(restarted, t.mock.fn(), t.mock.fn());

  assert.equal(loaded.getSettings().shortcut, "F2");
  assert.equal(loaded.getSettings().refreshShortcut, "Alt+Shift+R");
  assert.equal(active.size, 1);
  active.get("F2")();
  assert.equal(restarted.mock.callCount(), 1);
  assert.equal(capture.mock.callCount(), 1);
  app.emit("will-quit");

  // 模拟另一份全新配置遇到系统热键冲突，不能退回单按 F1。
  app.getPath = () => {
    return join(root, "fresh");
  };

  blocked.add(initial);
  register.mock.resetCalls();
  const unavailable = registerSettings(t.mock.fn(), t.mock.fn(), t.mock.fn());

  assert.equal(unavailable.getSettings().shortcut, initial);
  assert.equal(handlers["shortcut:available"](), false);
  assert.equal(active.size, 0);
  assert.equal(register.mock.callCount(), 1);
  assert.equal(register.mock.calls[0].arguments[0], initial);
});
test("刷新默认 F5，旧存档已将 F5 用于全局截图时避让，异常设置不覆盖截图键", () => {
  for (const mac of [
    true,
    false
  ]) {
    assert.equal(defaultSettings(mac).refreshShortcut, "F5");
    assert.equal(parseSettings({
      shortcut: "F2"
    }, mac).refreshShortcut, "F5");

    for (const refreshShortcut of [
      undefined,
      null,
      "F5",
      "Tab",
      "F25",
      "MediaPlayPause"
    ]) {
      const parsed = parseSettings({
        shortcut: "F5",
        refreshShortcut
      }, mac);

      assert.equal(parsed.shortcut, "F5");
      assert.equal(parsed.refreshShortcut, "F6");
    }
  }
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

test("单键 F2 可在 macOS 和 Windows 之间双向迁移", async () => {
  for (const mac of [
    true,
    false
  ]) {
    const incoming = await decodeExcel(await encodeExcel(snapshot(!mac, "F2")));

    const plan = planImport(snapshot(mac), incoming, "F2.xlsx", mac);

    assert.equal(incoming.settings.shortcut, "F2");
    assert.equal(plan.preview.shortcutKept, false);
    assert.equal(plan.next.settings.shortcut, "F2");
  }
});
test("Mac 导出的 Fn+2 在另一台 Mac 上恢复，在 Windows 上保留本机 F2", async () => {
  const file = await decodeExcel(await encodeExcel(snapshot(true, "Fn+2")));

  const mac = planImport(snapshot(true, "F2"), file, "Fn.xlsx", true);

  const windows = planImport(snapshot(false, "F2"), file, "Fn.xlsx", false);

  assert.equal(file.settings.shortcut, "Fn+2");
  assert.equal(mac.preview.shortcutKept, false);
  assert.equal(mac.next.settings.shortcut, "Fn+2");
  assert.equal(windows.preview.shortcutKept, true);
  assert.equal(windows.next.settings.shortcut, "F2");
});
test("Excel 保留来源系统的专用组合键，目标系统不支持时保留本机 F2", async () => {
  for (const mac of [
    true,
    false
  ]) {
    const shortcut = mac ? "Command+Shift+2" : "Super+Shift+S";

    const file = await decodeExcel(await encodeExcel(snapshot(mac, shortcut)));

    const plan = planImport(snapshot(!mac, "F2"), file, "迁移.xlsx", !mac);

    assert.equal(file.settings.shortcut, shortcut);
    assert.equal(plan.preview.shortcutKept, true);
    assert.equal(plan.next.settings.shortcut, "F2");
  }
});
test("旧 Excel 无刷新键时保留本地记录，遇到与全局截图键冲突时自动避让", async () => {
  const local = snapshot(false, "F2");

  local.settings.refreshShortcut = "F8";
  const old = snapshot(false, "F4");

  delete old.settings.refreshShortcut;
  const file = await decodeExcel(await encodeExcel(old));

  assert.equal(file.settings.refreshShortcut, undefined);
  assert.equal(planImport(local, file, "旧版.xlsx", false).next.settings.refreshShortcut, "F8");
  old.settings.shortcut = "F8";
  const conflict = planImport(local, await decodeExcel(await encodeExcel(old)), "旧版.xlsx", false);

  assert.equal(conflict.next.settings.shortcut, "F8");
  assert.equal(conflict.next.settings.refreshShortcut, "F5");
});
test("Excel 单独识别刷新键的来源平台，导入时只回退目标平台不支持的按键", async () => {
  for (const mac of [
    true,
    false
  ]) {
    const incoming = snapshot(mac, "F2");

    const shortcut = mac ? "Command+Shift+R" : "Super+Shift+R";

    incoming.settings.refreshShortcut = shortcut;
    const file = await decodeExcel(await encodeExcel(incoming));

    assert.equal(file.settings.refreshShortcut, shortcut);
    assert.equal(planImport(snapshot(mac), file, "同平台.xlsx", mac).next.settings.refreshShortcut, shortcut);
    const local = snapshot(!mac);

    local.settings.refreshShortcut = "F8";
    const plan = planImport(local, file, "跨平台.xlsx", !mac);

    assert.equal(plan.next.settings.shortcut, "F2");
    assert.equal(plan.next.settings.refreshShortcut, "F8");
    assert.equal(plan.preview.shortcutKept, true);
  }
});
test("拒绝刷新键无效或与截图键重复的 Excel，包括修饰键排列不同的组合", async () => {
  for (const refreshShortcut of [
    "Alt+Shift+R",
    "Escape",
    null
  ]) {
    const incoming = snapshot(false, "Shift+Alt+R");

    incoming.settings.refreshShortcut = refreshShortcut;
    await assert.rejects(async () => {
      await decodeExcel(await encodeExcel(incoming));
    }, /设置数据/u);
  }
});

test("选区自定义键独立保存，拒绝按键重复、缺失、非法和规范化后的冲突", () => {
  const base = defaultSettings(true);

  const selectionKeys = {
    cancel: "Shift+Alt+Q",
    left: "A",
    right: "D",
    up: "W",
    down: "S"
  };

  const result = patchSettings(base, {
    selectionKeys,
    refreshShortcut: "F3"
  }, true);

  assert.equal(result.selectionKeys.cancel, "Alt+Shift+Q");
  assert.deepEqual(parseSettings(structuredClone(result), true), result);
  assert.equal(base.selectionKeys.cancel, "Escape");

  for (const patch of [
    {
      shortcut: "D"
    },
    {
      refreshShortcut: "Shift+Alt+Q"
    },
    {
      selectionKeys: null
    },
    {
      selectionKeys: {
        up: "W"
      }
    },
    ...[
      "S",
      "F3",
      "Fn+F1",
      "Tab",
      "Alt+Shift+Q",
      "F25",
      "VolumeUp"
    ].map(left => {
      return {
        selectionKeys: {
          ...selectionKeys,
          left
        }
      };
    })
  ]) {
    assert.throws(() => {
      patchSettings(result, patch, true);
    }, /快捷键/);
  }
});

test("旧设置即使已占用方向键，所有选区操作仍有独立按键", () => {
  const saved = parseSettings({
    shortcut: "Left",
    refreshShortcut: "F6"
  }, false);

  const all = [
    saved.shortcut,
    saved.refreshShortcut,
    ...Object.values(saved.selectionKeys)
  ];

  assert.equal(saved.shortcut, "Left");
  assert.equal(new Set(all).size, 7);
  assert.ok(parseSettings.validShortcuts(saved, false));
});

test("Excel 保留自定义选区键，跨平台回退仅替换不受支持项，旧文件沿用本机配置", async () => {
  const local = snapshot(false, "F2");

  local.settings.selectionKeys.up = "W";
  const incoming = snapshot(true, "F7");

  incoming.settings.selectionKeys.up = "Command+U";
  incoming.settings.selectionKeys.cancel = "F8";
  const file = await decodeExcel(await encodeExcel(incoming));

  assert.deepEqual(planImport(snapshot(true), file, "原平台.xlsx", true).next.settings.selectionKeys, incoming.settings.selectionKeys);
  const plan = planImport(local, file, "跨平台.xlsx", false);

  assert.ok(plan.preview.shortcutKept);
  assert.equal(plan.next.settings.selectionKeys.up, "W");
  assert.equal(plan.next.settings.selectionKeys.cancel, "F8");
  delete incoming.settings.selectionKeys;
  const legacy = await decodeExcel(await encodeExcel(incoming));

  assert.equal(legacy.settings.selectionKeys, undefined);
  assert.deepEqual(planImport(local, legacy, "旧版.xlsx", false).next.settings.selectionKeys, local.settings.selectionKeys);
});
