/**
 * 验证引导页按平台和当前设置展示快捷键，独立处理截图与录屏状态。
 */
import assert from "node:assert/strict";
import test from "node:test";

import shortcutGroups from "@/app/onboarding/shortcuts/shortcutGroups";
import initialize from "@/i18/initialize";
import {
  defaultSettings,
  parseSettings
} from "@/settings/schema";

/**
 * 按实际读取设置的路径生成引导数据。
 * @param mac 是否模拟 macOS 环境。
 * @param settings 待解析的存档。
 * @param state 全局键注册状态。
 * @returns 截图快捷键及相关工具的状态。
 */
function read(mac, settings = {}, state = {}) {
  return shortcutGroups({
    prefs: parseSettings(settings, mac),
    available: true,
    ...state
  }, mac);
}

test("引导按系统显示默认截图键，仅列出可修改的七个按键", () => {
  for (const mac of [
    true,
    false
  ]) {
    const guide = read(mac);

    const actions = Object.fromEntries([
      ...guide.workspace,
      guide.precision
    ].flatMap(({
      scope, actions: rows
    }) => {
      return rows.map(({
        name, keys
      }) => {
        return [
          `${scope} · ${name}`,
          keys.join("+")
        ];
      });
    }));

    assert.deepEqual(actions, {
      "全局 · 唤起截图": mac ? "Fn+F1" : "Alt+F1",
      "普通截图浮层 · 刷新截图": "F5",
      "截图浮层 · 取消截图": "Esc",
      "精确取点 · 向上取点": "↑",
      "精确取点 · 向下取点": "↓",
      "精确取点 · 向左取点": "←",
      "精确取点 · 向右取点": "→"
    });
  }
});

test("引导展示修改后的截图、刷新、取消和取点键，不再提示备用搜索键", () => {
  const guide = read(true, {
    shortcut: "Command+K",
    refreshShortcut: "Alt+F7",
    selectionKeys: {
      cancel: "Shift+Q",
      up: "W",
      down: "S",
      left: "A",
      right: "D"
    }
  }, {
    available: false
  });

  assert.equal(guide.capture.status, "快捷键注册失败");
  assert.equal(guide.capture.actions[0].keys.join("+"), "⌘+K");
  assert.ok(!("search" in guide));
  assert.equal(guide.workspace[1].actions[0].keys.join("+"), "⌥+F7");
  assert.equal(guide.workspace[2].actions[0].keys.join("+"), "Shift+Q");
  assert.deepEqual(guide.precision.actions.map(action => {
    return action.keys.join("+");
  }), [
    "W",
    "S",
    "A",
    "D"
  ]);
  assert.equal(read(false, {
    shortcut: "F5"
  }).workspace[1].actions[0].keys.join("+"), "F6");
});

test("停用普通截图后仍可在滚动截图时取消和取点", () => {
  const prefs = defaultSettings(false);

  prefs.enabled.screenshot = false;
  prefs.enabled.ocr = false;
  const guide = read(false, prefs, {
    available: false
  });

  assert.equal(guide.capture.status, "已停用");
  assert.equal(guide.workspace[1].status, "已停用");
  assert.equal(guide.workspace[2].status, "已停用");
  assert.equal(guide.precision.status, "已停用");
  assert.deepEqual(guide.disabledTools, [
    "滚动截图",
    "图片转文字"
  ]);
  prefs.enabled.scroll = true;
  const scrolling = read(false, prefs);

  assert.equal(scrolling.workspace[1].status, "已停用");
  assert.equal(scrolling.workspace[2].status, undefined);
  assert.equal(scrolling.precision.status, undefined);
});

test("Windows 自定义截图键与录屏开关互不影响，截图页只提示关联工具的停用状态", () => {
  const prefs = defaultSettings(false);

  prefs.shortcut = "Super+K";
  prefs.refreshShortcut = "Alt+F7";
  prefs.enabled.scroll = true;
  const enabled = read(false, prefs);

  assert.equal(enabled.capture.actions[0].keys.join("+"), "Win+K");
  assert.equal(enabled.workspace[1].actions[0].keys.join("+"), "Alt+F7");
  assert.deepEqual(enabled.disabledTools, []);
  prefs.enabled["screen-recorder"] = false;
  assert.deepEqual(read(false, prefs), enabled);
});

test("英文界面翻译引导分组、媒体按键和小键盘键名", async () => {
  try {
    await initialize("en-US");
    const guide = read(false, {
      shortcut: "VolumeUp",
      refreshShortcut: "Control+num2"
    });

    assert.equal(guide.capture.scope, "Global");
    assert.equal(guide.capture.actions[0].keys[0], "Volume up");
    assert.equal(guide.workspace[1].actions[0].keys.join("+"), "Ctrl+Num 2");
    assert.equal(guide.precision.actions[0].name, "Move cursor up");
  } finally {
    await initialize("zh-CN");
  }
});
