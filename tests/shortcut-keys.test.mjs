/**
 * 验证截图快捷键的物理按键识别、平台校验及兼容性。
 */
import assert from "node:assert/strict";
import test from "node:test";

import keyCombination from "@/settings/schema/keyCombination";
import normalizeOverlayShortcut from "@/settings/schema/normalizeOverlayShortcut";
import {
  normalizeShortcut,
  parseSettings
} from "@/settings/schema";

function press(code, key, modifiers = {}) {
  return {
    code,
    key,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    ...modifiers
  };
}

test("数字行 Fn+2、普通 2、功能键 F2 和小键盘 2 各自独立", () => {
  const digit = press("Digit2", "2");

  const numpad = press("Numpad2", "2");

  const functionKey = press("F2", "F2");

  assert.equal(keyCombination(digit, true, true), "Fn+2");
  assert.equal(keyCombination(digit, true, false), "2");
  assert.equal(keyCombination(functionKey, true, false), "F2");
  assert.equal(keyCombination(numpad, true, false), "num2");
  assert.equal(keyCombination(functionKey, true, true), "F2");
  assert.equal(keyCombination(numpad, true, true), undefined);
  assert.equal(keyCombination(digit, false, true), undefined);
});

test("Windows 录制截图时区分 Alt + F1、单按 F1 和数字行 Alt + 1", () => {
  const alt = {
    altKey: true
  };

  assert.equal(keyCombination(press("F1", "F1", alt), false, false), "Alt+F1");
  assert.equal(keyCombination(press("Unidentified", "F1", alt), false, false), "Alt+F1");
  assert.equal(keyCombination(press("F1", "F1"), false, false), "F1");
  assert.equal(keyCombination(press("Digit1", "1", alt), false, false), "Alt+1");
  assert.equal(normalizeShortcut("Alt+F1", false), "Alt+F1");
});

test("Mac 录制截图时只有实体 Fn 配合 F1 才能生成默认组合", () => {
  const f1 = press("F1", "F1");

  const held = () => {
    return true;
  };

  const released = () => {
    return false;
  };

  assert.equal(keyCombination(f1, true, true, released), "F1");
  assert.equal(keyCombination(f1, true, false, held), "Fn+F1");
  assert.equal(keyCombination(press("Unidentified", "F1"), true, true, held), "Fn+F1");
  assert.equal(keyCombination(press("Digit1", "1"), true, true, held), "Fn+1");
  assert.equal(keyCombination(f1, false, false, held), "F1");
  assert.equal(keyCombination(press("F1", "F1", {
    shiftKey: true
  }), true, true, held), "Shift+F1");
  assert.equal(normalizeShortcut("Fn+F1", true), "Fn+F1");
  assert.equal(normalizeShortcut("Fn+F1", false), undefined);
  assert.equal(normalizeOverlayShortcut("Fn+F1", true), undefined);
  assert.equal(normalizeOverlayShortcut("F1", true), "F1");
});

test("Mac 录制 F1～F24 时忽略系统附带的 Fn 标记，保留其他修饰键", () => {
  const readFn = () => {
    assert.fail("功能键不应查询原生 Fn 状态");
  };

  for (let index = 1; index <= 24; index++) {
    const key = `F${index}`;

    assert.equal(keyCombination(press(key, key), true, true), key);
    assert.equal(keyCombination(press(key, key), true, readFn), key);
    assert.equal(keyCombination(press("Unidentified", key), true, readFn), key);
    assert.equal(keyCombination(press("", key, {
      metaKey: true,
      ctrlKey: true,
      altKey: true,
      shiftKey: true
    }), true, readFn), `Command+Control+Alt+Shift+${key}`);

    if (index !== 1) {
      assert.equal(keyCombination(press(key, key), true, readFn, readFn), key);
      assert.equal(normalizeShortcut(`Fn+${key}`, true), undefined);
    }
  }
});

test("Mac 在数字行仍按物理键录制 Fn+0～9", () => {
  for (let index = 0; index <= 9; index++) {
    const digit = press(`Digit${index}`, String(index));

    assert.equal(keyCombination(digit, true, () => {
      return true;
    }), `Fn+${index}`);
    assert.equal(keyCombination(digit, true, () => {
      return false;
    }), String(index));
  }
});

test("Mac 根据物理键录制 Fn 组合，修饰键顺序固定", () => {
  const shifted = press("Digit2", "@", {
    shiftKey: true,
    metaKey: true
  });

  const letter = press("KeyA", "å", {
    altKey: true
  });

  assert.equal(keyCombination(shifted, true, true), "Fn+Command+Shift+2");
  assert.equal(keyCombination(letter, true, true), "Fn+Alt+A");
  assert.equal(keyCombination(press("Comma", ","), true, true), "Fn+,");
  assert.equal(normalizeShortcut("Shift+Fn+Command+2", true), "Fn+Command+Shift+2");
  assert.equal(parseSettings({
    shortcut: "Fn+2"
  }, true).shortcut, "Fn+2");
});

test("支持无修饰键的主键、单独搭配 Shift 和旧版组合键", () => {
  for (const mac of [
    true,
    false
  ]) {
    for (let index = 1; index <= 24; index++) {
      const key = `F${index}`;

      assert.equal(normalizeShortcut(key, mac), key);
    }

    assert.equal(normalizeShortcut("A", mac), "A");
    assert.equal(normalizeShortcut("2", mac), "2");
    assert.equal(normalizeShortcut("Shift+S", mac), "Shift+S");
    assert.equal(keyCombination(press("ArrowUp", "ArrowUp"), mac, false), "Up");
    assert.equal(keyCombination(press("Space", " "), mac, false), "Space");
    const old = mac ? "Command+Alt+F8" : "Control+Alt+F8";

    assert.equal(parseSettings({
      shortcut: old
    }, mac).shortcut, old);
  }
});

test("不支持的 Fn 组合、重复修饰键和非法主键均被拒绝", () => {
  assert.equal(normalizeShortcut("Fn+2", false), undefined);

  for (const invalid of [
    "Fn",
    "Fn+",
    "Fn+Shift+F1",
    "Command+Fn+F1",
    "Fn+Fn+F1",
    "Fn+F2",
    "Fn+num2",
    "Fn+Fn+2",
    "Shift+Shift+A",
    "Control+Command+Control+2",
    "Alt++2",
    "2+A",
    "F0",
    "F25",
    "Unknown"
  ]) {
    assert.equal(normalizeShortcut(invalid, true), undefined, invalid);
  }
});
