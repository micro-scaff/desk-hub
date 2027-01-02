/**
 * 验证引导键盘操作、双语文案及打包使用的本地幼宠插图资源。
 */
import assert from "node:assert/strict";
import {
  readFileSync,
  statSync
} from "node:fs";
import test from "node:test";

import {
  guideSteps
} from "@/app/onboarding/contracts";
import guardGuideKeys from "@/app/onboarding/renderer/guardGuideKeys";
import translate from "@/i18";
import initialize from "@/i18/initialize";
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

const localizedGuides = {
  "zh-CN": resources.zh.onboarding,
  "en-US": resources.en.onboarding
};

for (const [
  locale,
  messages
] of Object.entries(localizedGuides)) {
  test(`${locale} 引导覆盖所有步骤、平台提示和工具数量、进度、版本插值`, async t => {
    t.after(() => {
      return initialize("zh-CN");
    });
    await initialize(locale);
    const welcome = guideSteps("welcome");

    const steps = [
      ...welcome,
      ...guideSteps("update")
    ];

    for (const step of steps) {
      assert.ok(messages[`${step}Title`]?.trim(), step);
      assert.ok(messages[`${step}Body`]?.trim(), step);
    }

    assert.equal(Object.keys(messages).filter(key => {
      return key.endsWith("Title") || key.endsWith("Body");
    }).length, steps.length * 2);

    const current = welcome.indexOf("recorder") + 1;

    const progress = translate("onboarding:step", {
      current,
      total: welcome.length
    });

    assert.ok(progress.includes(String(current)));
    assert.ok(progress.includes(String(welcome.length)));
    assert.ok(translate("onboarding:welcomeBody", {
      count: 37
    }).includes("37"));
    assert.ok(translate("onboarding:version", {
      version: "1.10.2"
    }).includes("1.10.2"));

    for (const key of [
      "recorderMacHint",
      "recorderWindowsHint",
      "capturePaused",
      "release140",
      "shortcutSettings",
      "configure"
    ]) {
      assert.ok(messages[key]?.trim(), key);
    }

    assert.notEqual(messages.recorderMacHint, messages.recorderWindowsHint);
  });
}

test("首次引导庭院插图只引用随源码分发的幼猫、幼犬原画和庭院背景", () => {
  const css = new URL("../src/app/onboarding/illustrations/Illustration.module.css", import.meta.url);

  const source = readFileSync(css, "utf8");

  const assets = new Set();

  for (const match of source.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/gu)) {
    const file = new URL(match[1], css);

    assert.ok(statSync(file).isFile(), file.href);
    assets.add(file.href);
  }

  const pets = new URL("../src/modules/pets/", import.meta.url);

  assert.deepEqual(assets, new Set([
    new URL("model/cat/assets/kitten/original/art.webp", pets).href,
    new URL("model/dog/assets/young/original/art.webp", pets).href,
    new URL("assets/garden/garden.webp", pets).href
  ]));
});
