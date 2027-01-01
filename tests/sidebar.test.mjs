/**
 * 验证收藏显示顺序、搜索定位和侧栏图标完整性。
 */
import assert from "node:assert/strict";
import test from "node:test";

import icons from "@/app/registry/icons";
import sidebarState from "@/app/renderer/components/Sidebar/sidebarState";
import {
  toolIds
} from "@/shared/contracts/tools";

test("侧栏只显示跨分类收藏，不改变首页，也不为临时打开的工具增加入口", () => {
  const favorites = [
    "tasks",
    "scroll",
    "pdf"
  ];

  const state = sidebarState(toolIds, favorites, "scroll");

  assert.equal(state.home, "screenshot");
  assert.deepEqual(state.shortcuts, favorites);
  assert.equal(state.searchCurrent, false);
  const other = sidebarState(toolIds, favorites, "ocr");

  assert.equal(other.searchCurrent, true);
  assert.deepEqual(other.shortcuts, state.shortcuts);
  assert.equal(sidebarState(toolIds, favorites, "settings").searchCurrent, false);
});

test("没有可见收藏时用搜索定位当前工具，收藏后改由对应入口定位", () => {
  const empty = sidebarState([
    "ocr"
  ], [
    "scroll"
  ], "ocr");

  assert.equal(empty.searchCurrent, true);
  assert.deepEqual(empty.shortcuts, []);

  const pinned = sidebarState([
    "ocr"
  ], [
    "scroll",
    "ocr"
  ], "ocr");

  assert.equal(pinned.searchCurrent, false);
  assert.deepEqual(pinned.shortcuts, [
    "ocr"
  ]);
});

test("停用工具时暂时隐藏它，再次启用时恢复原顺序，空收藏不自动回填", () => {
  const favorites = [
    "tasks",
    "ocr",
    "calendar"
  ];

  const subset = sidebarState([
    "calendar",
    "tasks"
  ], favorites, "tasks");

  assert.equal(subset.home, "calendar");
  assert.deepEqual(subset.shortcuts, [
    "tasks",
    "calendar"
  ]);
  assert.deepEqual(sidebarState(toolIds, favorites, "ocr").shortcuts, [
    "tasks",
    "ocr",
    "calendar"
  ]);
  assert.deepEqual(sidebarState(toolIds, [], "scroll").shortcuts, []);
  assert.deepEqual(sidebarState([], favorites, "settings"), {
    home: undefined,
    shortcuts: [],
    searchCurrent: false
  });
});

test("所有已注册工具均有独立的导航图标", () => {
  const symbols = toolIds.map(id => {
    return icons[id];
  });

  assert.ok(symbols.every(Boolean));
  assert.equal(new Set(symbols).size, toolIds.length);
});
