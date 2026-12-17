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
    "pdf-merge"
  ];

  const state = sidebarState(toolIds, favorites, "scroll");

  assert.equal(state.home, "screenshot");
  assert.deepEqual(state.shortcuts, favorites);
  assert.equal(state.allCurrent, false);
  const other = sidebarState(toolIds, favorites, "ocr");

  assert.equal(other.allCurrent, true);
  assert.deepEqual(other.shortcuts, state.shortcuts);
  assert.equal(sidebarState(toolIds, favorites, "settings").allCurrent, false);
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
    allCurrent: false
  });
});

test("所有工具都有独立的图标，可同时收藏图片水印和 PDF 水印", () => {
  const symbols = toolIds.map(id => {
    return icons[id];
  });

  assert.ok(symbols.every(Boolean));
  assert.equal(new Set(symbols).size, toolIds.length);
});
