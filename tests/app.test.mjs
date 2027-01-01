/**
 * 验证应用导航、设置解析和工具搜索等行为。
 */
import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import test from "node:test";

import {
  defaultSettings,
  normalizeShortcut,
  parseSettings
} from "@/settings/schema";
import {
  filterTools,
  toolGroups
} from "@/shared/contracts/tools";
import createNavigation from "@/app/main/windows/createNavigation";

function makeWindow() {
  const messages = [];

  // eslint-disable-next-line unicorn/prefer-event-target -- 与 Electron 的 WebContents 保持相同的事件接口。
  const contents = new EventEmitter();

  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟窗口独立的 IPC 消息总线。
  contents.ipc = new EventEmitter();

  contents.isDestroyed = () => {
    return false;
  };

  contents.send = (...args) => {
    messages.push(args);
  };

  return {
    navigate: createNavigation(contents),
    messages,
    contents,
    ready: () => {
      return contents.ipc.emit("navigation:ready");
    }
  };
}

test("主窗口加载期间保留最新截图和之后的导航，重复就绪不重复识别", () => {
  const {
    navigate, messages, ready
  } = makeWindow();

  const latest = Uint8Array.of(2);

  navigate("settings");
  navigate(Uint8Array.of(1));
  navigate(latest);
  navigate("calendar");
  assert.equal(messages.length, 0);
  ready();
  ready();
  assert.deepEqual(messages, [
    [
      "extract",
      latest
    ],
    [
      "navigate",
      "calendar"
    ]
  ]);
});

test("主文档重载后重新等待监听器，页内导航不影响后续投递", () => {
  const {
    navigate, messages, ready, contents
  } = makeWindow();

  const image = Uint8Array.of(3);

  ready();
  contents.emit("did-start-navigation", {
    isMainFrame: true,
    isSameDocument: true
  });
  navigate("calendar");
  assert.equal(messages.length, 1);
  contents.emit("did-start-navigation", {
    isMainFrame: true,
    isSameDocument: false
  });
  navigate("settings");
  navigate(image);
  assert.equal(messages.length, 1);
  ready();
  assert.deepEqual(messages.at(-1), [
    "extract",
    image
  ]);
});

test("Electron 22 位置参数只在主文档重载时重置导航状态", () => {
  const {
    navigate, messages, ready, contents
  } = makeWindow();

  ready();
  contents.emit("did-start-navigation", {}, "file:///page.html#anchor", true, true);
  contents.emit("did-start-navigation", {}, "file:///frame.html", false, false);
  navigate("calendar");
  contents.emit("did-start-navigation", {}, "file:///page.html", false, true);
  navigate("settings");
  assert.equal(messages.length, 1);
  ready();
  assert.deepEqual(messages.at(-1), [
    "navigate",
    "settings"
  ]);
});

test("快捷键按平台校验，顺序不同的修饰键映射到同一个组合", () => {
  assert.equal(defaultSettings(true).shortcut, "Fn+F1");
  assert.equal(parseSettings({}, true).shortcut, "Fn+F1");
  assert.equal(parseSettings({
    shortcut: "Fn+1"
  }, true).shortcut, "Fn+1");
  assert.equal(parseSettings({
    shortcut: "Command+Shift+2"
  }, true).shortcut, "Command+Shift+2");
  assert.equal(normalizeShortcut("Fn+1", true), "Fn+1");
  assert.equal(normalizeShortcut("Fn+1", false), undefined);
  assert.equal(defaultSettings(false).shortcut, "Alt+F1");
  assert.equal(parseSettings({}, false).shortcut, "Alt+F1");
  assert.equal(parseSettings({
    shortcut: "Alt+1"
  }, false).shortcut, "Alt+1");
  assert.equal(parseSettings({
    shortcut: "Alt+Shift+S"
  }, false).shortcut, "Alt+Shift+S");
  assert.equal(normalizeShortcut("Alt+1", false), "Alt+1");
  assert.equal(normalizeShortcut("Shift+Alt+S", false), "Alt+Shift+S");
  assert.equal(normalizeShortcut("Command+Shift+2", false), undefined);
  assert.equal(normalizeShortcut("Alt+Alt+S", true), undefined);
  assert.equal(normalizeShortcut("Shift+2", true), "Shift+2");
  assert.equal(normalizeShortcut("Shift", true), undefined);
});

test("旧设置缺少工具时补齐默认值，非法字段不会污染后续设置", () => {
  const next = parseSettings({
    enabled: {
      ocr: false,
      calendar: "false"
    },
    appearance: {
      mode: "dark",
      primaryColor: "invalid"
    },
    shortcut: "F25"
  }, false);

  assert.equal(next.enabled.ocr, false);
  assert.equal(next.enabled.calendar, true);
  assert.equal(next.appearance.mode, "dark");
  assert.equal(next.appearance.primaryColor, "#8050C7");
  assert.equal(next.shortcut, "Alt+F1");
  assert.equal(defaultSettings(false).enabled.ocr, true);
});

test("导航与设置统一按分组、工具名和英文标识搜索，忽略空格与大小写", () => {
  assert.deepEqual(filterTools(" ".repeat(3)), toolGroups);
  assert.deepEqual(filterTools("文档 处理"), [
    toolGroups[2]
  ]);
  assert.deepEqual(filterTools("Ocr")[0].ids, [
    "ocr"
  ]);
  assert.deepEqual(filterTools("代 办")[0].ids, [
    "tasks"
  ]);
  assert.deepEqual(filterTools("日 常", [
    "tasks",
    "notes",
    "ocr"
  ])[0].ids, [
    "notes",
    "tasks"
  ]);
  assert.deepEqual(filterTools("图片转文字", [
    "notes"
  ]), []);
  assert.deepEqual(filterTools("", []), []);
});

test("按常用说法、操作或英文组合搜索，只返回已启用的工具", () => {
  const cases = {
    长截图: "scroll",
    识别文字: "ocr",
    白板: "screenshot",
    备忘录: "notes",
    日程: "calendar",
    ToDo: "tasks"
  };

  for (const [
    query,
    id
  ] of Object.entries(cases)) {
    assert.deepEqual(filterTools(query).flatMap(group => {
      return group.ids;
    }), [
      id
    ]);
    assert.deepEqual(filterTools(query, []), []);
  }
});
