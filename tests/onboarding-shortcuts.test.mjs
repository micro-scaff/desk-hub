/**
 * 验证引导页按平台和当前设置展示快捷键。
 */
import assert from "node:assert/strict";
import test from "node:test";

import shortcutGroups from "@/app/onboarding/shortcuts/shortcutGroups";
import initialize from "@/i18/initialize";
import {
  defaultSettings,
  parseSettings
} from "@/settings/schema";

function read(mac, settings = {}, state = {}) {
  return shortcutGroups({
    prefs: parseSettings(settings, mac),
    available: true,
    alternateSearch: false,
    ...state
  }, mac);
}

test("引导按系统选择默认键帽，区分作用域并完整列出可替代的按键", () => {
  for (const mac of [
    true,
    false
  ]) {
    const guide = read(mac);

    const command = mac ? "⌘" : "Ctrl";

    const actions = Object.fromEntries([
      ...guide.workspace,
      ...guide.editing
    ].flatMap(({
      scope, actions: rows
    }) => {
      return rows.map(({
        name, keys, alternative
      }) => {
        return [
          `${scope} · ${name}`,
          alternative ? `${keys.join("+")} / ${alternative.join("+")}` : keys.join("+")
        ];
      });
    }));

    assert.deepEqual(actions, {
      "全局 · 唤起截图": mac ? "Fn+F1" : "Alt+F1",
      "主窗口 · 搜索工具": `${command}+K`,
      "普通截图浮层 · 刷新截图": "F5",
      "截图浮层 · 取消截图": "Esc",
      "桌面贴图 · 关闭贴图": "Esc",
      "日程与待办编辑 · 保存": `${command}+S`,
      "截图编辑 · 复制成图": `Enter / ${command}+C`,
      "截图编辑 · 另存图片": `${command}+S`,
      "截图编辑 · 快速保存": `${command}+Shift+S`,
      "截图编辑 · 钉在桌面": `${command}+P / F3`,
      "标注编辑 · 撤销": `${command}+Z`,
      "标注编辑 · 重做": `${command}+Shift+Z`
    });
  }
});

test("截图、刷新与搜索冲突调整随配置变化，注册失败保留用户设置的键帽", () => {
  const guide = read(true, {
    shortcut: "Command+K",
    refreshShortcut: "Alt+F7"
  }, {
    alternateSearch: true,
    available: false
  });

  assert.equal(guide.capture.status, "快捷键注册失败");
  assert.equal(guide.capture.actions[0].keys.join("+"), "⌘+K");
  assert.equal(guide.search.actions[0].keys.join("+"), "⌘+Shift+K");
  assert.equal(guide.workspace[2].actions[0].keys.join("+"), "⌥+F7");
  assert.equal(guide.workspace[2].status, undefined);
  assert.equal(read(false, {
    shortcut: "F5"
  }).workspace[2].actions[0].keys.join("+"), "F6");
});

test("停用截图后区分共用编辑器与普通截图，说明 OCR 与日程工具状态", () => {
  const prefs = defaultSettings(false);

  prefs.enabled.screenshot = false;
  prefs.enabled.calendar = false;
  prefs.enabled.ocr = false;
  const guide = read(false, prefs, {
    available: false
  });

  assert.equal(guide.capture.status, "已停用");
  assert.equal(guide.workspace[2].status, "已停用");
  assert.equal(guide.workspace.at(-1).status, "日历已停用");
  assert.equal(guide.editing[0].status, "已停用");
  assert.deepEqual(guide.disabledTools, [
    "滚动截图",
    "图片转文字"
  ]);
  prefs.enabled.scroll = true;
  const scrolling = read(false, prefs);

  assert.equal(scrolling.workspace[2].status, "已停用");
  assert.equal(scrolling.editing[0].status, undefined);
  assert.equal(scrolling.editing[1].status, undefined);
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
    assert.equal(guide.workspace[2].actions[0].keys.join("+"), "Ctrl+Num 2");
  } finally {
    await initialize("zh-CN");
  }
});
