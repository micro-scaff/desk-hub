/**
 * 验证设置中的全量工具、停用筛选和收藏顺序使用同一份工具配置。
 */
import assert from "node:assert/strict";
import test from "node:test";

import toolSections from "@/settings/components/ToolSettings/toolSections";
import {
  defaultSettings
} from "@/settings/schema";
import {
  editFavorites,
  reorderFavorites
} from "@/settings/favorites";
import {
  toolIds,
  filterTools
} from "@/shared/contracts/tools";

test("管理页可搜索已停用的工具，快速搜索仍只显示已启用工具", () => {
  const {
    enabled, favorites
  } = defaultSettings(false);

  const all = toolSections("all", "", enabled, favorites);

  assert.deepEqual(all.flatMap(group => {
    return group.ids;
  }), toolIds);
  assert.ok(all.every(group => {
    return !group.sortable;
  }));

  const disabled = toolSections("disabled", "长截图", enabled, favorites);

  assert.deepEqual(disabled[0].ids, [
    "scroll"
  ]);
  assert.deepEqual(toolSections("disabled", "录屏", enabled, favorites), []);

  const visible = toolIds.filter(id => {
    return enabled[id];
  });

  assert.deepEqual(filterTools("长截图", visible), []);
  assert.deepEqual(toolSections("all", "长截图", enabled, favorites), disabled);
});

test("已收藏按侧栏顺序排列，停用项保留位置，分类筛选时禁止局部排序", () => {
  const {
    enabled
  } = defaultSettings(true);

  const saved = [
    "ocr",
    "scroll",
    "tasks",
    "screenshot"
  ];

  const groups = toolSections("favorites", "", enabled, saved);

  assert.equal(groups.length, 2);
  assert.equal(groups[0].sortable, true);
  assert.deepEqual(groups[0].ids, [
    "ocr",
    "tasks",
    "screenshot"
  ]);
  assert.equal(groups[1].sortable, false);
  assert.deepEqual(groups[1].ids, [
    "scroll"
  ]);

  const filtered = toolSections("favorites", "截图与识别", enabled, saved);

  assert.deepEqual(filtered[0].ids, [
    "ocr",
    "screenshot"
  ]);
  assert.equal(filtered[0].sortable, false);

  const moved = reorderFavorites(saved, groups[0].ids, "screenshot", "ocr");

  enabled.scroll = true;
  const restored = toolSections("favorites", "", enabled, moved);

  assert.equal(restored.length, 1);
  assert.deepEqual(restored[0].ids, [
    "screenshot",
    "scroll",
    "ocr",
    "tasks"
  ]);
});

test("星标和开关独立，允许只收藏停用项和清空收藏", () => {
  const {
    enabled
  } = defaultSettings(true);

  const pinned = editFavorites([], toolIds, "scroll");

  assert.equal(enabled.scroll, false);
  const hidden = toolSections("favorites", "", enabled, pinned);

  assert.equal(hidden.length, 1);
  assert.deepEqual(hidden[0].ids, [
    "scroll"
  ]);
  assert.equal(hidden[0].sortable, false);

  const removed = editFavorites(pinned, toolIds, "scroll");

  assert.deepEqual(toolSections("favorites", "", enabled, removed), []);
  enabled.scroll = true;
  assert.deepEqual(toolSections("disabled", "", enabled, removed), []);
});
