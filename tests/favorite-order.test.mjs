/**
 * 覆盖收藏的增删、拖动与键盘排序规则。
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  editFavorites,
  reorderFavorites
} from "@/settings/favorites";
import sameFavorites from "@/settings/favorites/sameFavorites";

const visible = [
  "screenshot",
  "scroll",
  "tasks",
  "calendar"
];

test("收藏使用追加顺序，移除只影响目标工具，允许清空", () => {
  const favorites = [
    "tasks",
    "screenshot",
    "ocr"
  ];

  assert.deepEqual(editFavorites(favorites, visible, "scroll"), [
    "tasks",
    "screenshot",
    "ocr",
    "scroll"
  ]);
  assert.deepEqual(editFavorites(favorites, visible, "screenshot"), [
    "tasks",
    "ocr"
  ]);
  assert.deepEqual(editFavorites([
    "tasks"
  ], visible, "tasks"), []);
  assert.deepEqual(editFavorites(favorites, visible, "ocr"), favorites);
  assert.deepEqual(favorites, [
    "tasks",
    "screenshot",
    "ocr"
  ]);
});

test("拖动收藏可跨多个可见项调整顺序，并保留停用工具的位置", () => {
  const favorites = Object.freeze([
    "tasks",
    "ocr",
    "screenshot",
    "calendar"
  ]);

  const moved = reorderFavorites(favorites, visible, "tasks", "calendar");

  assert.deepEqual(moved, [
    "screenshot",
    "ocr",
    "calendar",
    "tasks"
  ]);
  assert.deepEqual(reorderFavorites(moved, visible, "tasks", "screenshot"), favorites);
  assert.equal(reorderFavorites(favorites, visible, "tasks", "tasks"), favorites);
  assert.equal(reorderFavorites(favorites, visible, "tasks", "ocr"), favorites);
});

test("收藏排序交换相邻可见项，跨过停用的工具并原位保留它们", () => {
  const favorites = Object.freeze([
    "tasks",
    "ocr",
    "notes",
    "screenshot",
    "calendar"
  ]);

  const moved = editFavorites(favorites, visible, "screenshot", -1);

  assert.deepEqual(moved, [
    "screenshot",
    "ocr",
    "notes",
    "tasks",
    "calendar"
  ]);
  assert.deepEqual(editFavorites(moved, visible, "screenshot", 1), favorites);
  assert.deepEqual(editFavorites(favorites, visible, "tasks", -1), favorites);
  assert.deepEqual(editFavorites(favorites, visible, "calendar", 1), favorites);
  assert.deepEqual(editFavorites(favorites, visible, "ocr", 1), favorites);
  assert.deepEqual(editFavorites(favorites, visible, "scroll", 1), favorites);
});

test("确认保存与撤销时按完整顺序比较快照，停用工具也参与校验", () => {
  const order = [
    "tasks",
    "ocr",
    "calendar"
  ];

  assert.equal(sameFavorites(order, structuredClone(order)), true);
  assert.equal(sameFavorites(order, [
    "tasks",
    "calendar"
  ]), false);
  assert.equal(sameFavorites(order, [
    "ocr",
    "tasks",
    "calendar"
  ]), false);
  assert.equal(sameFavorites(order, [
    "tasks",
    "scroll",
    "calendar"
  ]), false);
  assert.equal(sameFavorites([], []), true);
});
