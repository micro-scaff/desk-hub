import assert from "node:assert/strict";
import test from "node:test";

import keyCombination from "@/settings/schema/keyCombination";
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

test("Mac 录制 F1～F24 时忽略切换功能键行的 Fn，保留其他修饰键", () => {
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
    assert.equal(normalizeShortcut(`Fn+${key}`, true), undefined);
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
