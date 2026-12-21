import assert from "node:assert/strict";
import {
  readdirSync,
  statSync
} from "node:fs";
import test from "node:test";

import {
  toolIds
} from "@/shared/contracts/tools";

test("每个工具 ID 对应一个同名目录和独立的 index.tsx 入口", () => {
  const modules = new URL("../src/modules/", import.meta.url);

  const directories = readdirSync(modules, {
    withFileTypes: true
  }).filter(item => {
    return item.isDirectory();
  }).map(item => {
    return item.name;
  });

  assert.deepEqual(new Set(directories), new Set(toolIds));

  for (const id of toolIds) {
    const entry = new URL(`${id}/index.tsx`, modules);

    assert.ok(statSync(entry, {
      throwIfNoEntry: false
    })?.isFile(), `缺少工具入口 ${entry.pathname}`);
  }
});
