import assert from "node:assert/strict";
import test from "node:test";

import editFavorites from "@/app/renderer/components/ToolSearch/editFavorites";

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
