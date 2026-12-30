import assert from "node:assert/strict";
import test from "node:test";

import {
  guideSteps
} from "@/app/onboarding/contracts";
import guardGuideKeys from "@/app/onboarding/renderer/guardGuideKeys";
import resources from "@/i18/resources";

function press(t, key, options = {}, dialog = {}) {
  const event = {
    key,
    type: "keydown",
    preventDefault: t.mock.fn(),
    stopImmediatePropagation: t.mock.fn(),
    ...options
  };

  guardGuideKeys({
    querySelector() {
      return null;
    },
    ...dialog
  }, event);
  assert.equal(event.stopImmediatePropagation.mock.callCount(), 1);

  return event.preventDefault.mock.callCount();
}

test("引导截获工具快捷键和按键抬起，保留原生按钮和窗口关闭操作", t => {
  for (const key of [
    "F3",
    "F5",
    "Delete",
    "Backspace"
  ]) {
    assert.equal(press(t, key), 1);
  }

  for (const key of [
    "k",
    "s",
    "c",
    "v",
    "p",
    "z"
  ]) {
    for (const modifier of [
      "metaKey",
      "ctrlKey"
    ]) {
      assert.equal(press(t, key, {
        [modifier]: true
      }), 1);
    }
  }

  assert.equal(press(t, "s", {
    type: "keyup"
  }), 0);
  assert.equal(press(t, "Escape"), 0);
  assert.equal(press(t, " "), 0);
  assert.equal(press(t, "Enter"), 0);
  assert.equal(press(t, "w", {
    metaKey: true,
    code: "KeyW"
  }), 0);
});

test("Tab 与 Shift+Tab 只在引导内循环，长内容支持键盘滚动", t => {
  const first = {
    focus: t.mock.fn()
  };

  const last = {
    focus: t.mock.fn()
  };

  const scrollBy = t.mock.fn();

  const dialog = {
    contains: () => {
      return true;
    },
    querySelectorAll: () => {
      return [
        first,
        last
      ];
    },
    querySelector: () => {
      return {
        clientHeight: 305,
        scrollBy
      };
    }
  };

  assert.equal(press(t, "Tab", {
    target: first
  }, dialog), 0);
  assert.equal(press(t, "Tab", {
    target: first,
    shiftKey: true
  }, dialog), 1);
  assert.equal(last.focus.mock.callCount(), 1);
  assert.equal(press(t, "Tab", {
    target: last
  }, dialog), 1);
  assert.equal(first.focus.mock.callCount(), 1);
  assert.equal(press(t, "PageDown", {}, dialog), 1);
  assert.deepEqual(scrollBy.mock.calls[0].arguments, [
    0,
    305
  ]);
});

test("欢迎、当前更新与兜底更新的所有步骤都配有中英文标题和说明", () => {
  const steps = [
    ...guideSteps("welcome", "1.2.0"),
    ...guideSteps("update", "1.2.0"),
    ...guideSteps("update", "9.9.9")
  ];

  for (const id of steps) {
    for (const language of Object.values(resources)) {
      assert.ok(language.onboarding[`${id}Title`]);
      assert.ok(language.onboarding[`${id}Body`]);
    }
  }
});
