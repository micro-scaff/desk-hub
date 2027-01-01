/**
 * 验证截图快捷键的匹配、录制与平台限制。
 */
import assert from "node:assert/strict";
import test from "node:test";

import matchesSelectionKey from "@/shared/capture/matchesSelectionKey";
import defaultSettings from "@/settings/schema/defaultSettings";
import normalizeOverlayShortcut from "@/settings/schema/normalizeOverlayShortcut";

function keyboard(t) {
  class Control {
    constructor(name) {
      this.name = name;
    }

    matches(selector) {
      return selector.split(", ").includes(this.name);
    }
  }

  Object.defineProperty(globalThis, "HTMLElement", {
    configurable: true,
    value: Control
  });
  t.after(() => {
    delete globalThis.HTMLElement;
  });

  return Control;
}

test("刷新默认 F5，改键后原按键失效，修饰键必须完全匹配", t => {
  keyboard(t);
  const f5 = {
    key: "F5",
    code: "F5"
  };

  for (const mac of [
    true,
    false
  ]) {
    const shortcut = defaultSettings(mac).refreshShortcut;

    assert.equal(shortcut, "F5");
    assert.ok(matchesSelectionKey(f5, shortcut, mac));
    assert.ok(!matchesSelectionKey(f5, "F8", mac));
    assert.ok(!matchesSelectionKey({
      ...f5,
      shiftKey: true
    }, shortcut, mac));
    const next = {
      key: "R",
      code: "KeyR",
      ctrlKey: true,
      shiftKey: true
    };

    assert.ok(matchesSelectionKey(next, "Control+Shift+R", mac));
    assert.ok(!matchesSelectionKey(next, "Control+R", mac));
    assert.ok(!matchesSelectionKey({
      ...next,
      altKey: true
    }, "Control+Shift+R", mac));
    assert.ok(matchesSelectionKey({
      key: "r",
      metaKey: true
    }, mac ? "Command+R" : "Super+R", mac));
  }
});

test("刷新避开文本、下拉选项、组合输入、长按和已被处理的键盘事件", t => {
  const Control = keyboard(t);

  for (const target of [
    new Control("input"),
    new Control("textarea"),
    new Control("select"),
    Object.assign(new Control("div"), {
      isContentEditable: true
    })
  ]) {
    assert.ok(!matchesSelectionKey({
      key: "r",
      code: "KeyR",
      target
    }, "R", true));
  }

  for (const flag of [
    "defaultPrevented",
    "isComposing",
    "repeat"
  ]) {
    assert.ok(!matchesSelectionKey({
      key: "F8",
      [flag]: true
    }, "F8", false));
  }

  for (const code of [
    "Enter",
    "Space"
  ]) {
    assert.ok(!matchesSelectionKey({
      key: code,
      code,
      target: new Control("button")
    }, code, false));
  }
});

test("取消和刷新可改用原来的输出快捷键，保留系统焦点导航和硬件限制", () => {
  for (const key of [
    "Escape",
    "Space",
    "Shift+Left",
    "Right",
    "Enter",
    "F3",
    "Alt+F3",
    "Command+A",
    "Control+C",
    "Command+Shift+S",
    "Control+Shift+Z",
    "Control+P"
  ]) {
    assert.equal(normalizeOverlayShortcut(key, true), key);
  }

  for (const key of [
    "Tab",
    "Shift+Tab",
    "MediaPlayPause",
    "Fn+2",
    "F25"
  ]) {
    assert.equal(normalizeOverlayShortcut(key, true), undefined, key);
  }

  assert.equal(normalizeOverlayShortcut("Shift+Command+R", true), "Command+Shift+R");
  assert.equal(normalizeOverlayShortcut("F8", false), "F8");
  assert.equal(normalizeOverlayShortcut("Alt+R", false), "Alt+R");
});
