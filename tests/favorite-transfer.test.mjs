/* eslint-disable no-await-in-loop -- 逐项读写工作簿，限制内存占用并按顺序验证存档。 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";
import verifySelection from "@/app/main/transfer/verifySelection";
import {
  defaultSettings,
  parseSettings,
  validFavorites
} from "@/settings/schema";
import {
  toolIds
} from "@/shared/contracts/tools";

function snapshot(favorites) {
  return {
    settings: {
      ...defaultSettings(true),
      favorites
    },
    tasks: [],
    notes: [],
    calendar: [],
    pets: null
  };
}

test("默认依次收藏截图、录屏和宠物，允许清空收藏和暂时停用工具", () => {
  const initial = [
    "screenshot",
    "screen-recorder",
    "pets"
  ];

  assert.deepEqual(parseSettings({}, true).favorites, initial);
  defaultSettings(false).favorites.pop();
  assert.deepEqual(defaultSettings(false).favorites, initial);
  assert.deepEqual(parseSettings({
    favorites: []
  }, true).favorites, []);
  const source = snapshot(toolIds.toReversed()).settings;

  source.enabled.ocr = false;
  const parsed = parseSettings(source, true);

  assert.deepEqual(parsed, source);
  assert.notEqual(parsed.favorites, source.favorites);
});
test("非法或重复的收藏编号在本地回退到初始值，导入文件则明确拒绝", async () => {
  for (const value of [
    null,
    "ocr",
    {},
    [
      "tasks",
      "tasks"
    ],
    [
      "unknown"
    ],
    [
      1
    ],
    [
      ...toolIds,
      "scroll"
    ]
  ]) {
    assert.equal(validFavorites(value), false);
    const data = snapshot(value);

    assert.deepEqual(parseSettings(data.settings, true).favorites, defaultSettings(true).favorites);
    await assert.rejects(async () => {
      await decodeExcel(await encodeExcel(data));
    }, /收藏列表无效/);
  }
});
test("旧 Excel 未提供收藏时保留本机顺序，含收藏的备份能改变顺序或主动清空", async () => {
  const local = snapshot([
    "notes",
    "tasks"
  ]);

  async function preview(incoming) {
    return planImport(local, await decodeExcel(await encodeExcel(incoming)), "DeskHub.xlsx", true);
  }

  const old = snapshot(undefined);

  old.settings.closeToTray = false;
  const legacy = await preview(old);

  assert.deepEqual(legacy.next.settings.favorites, local.settings.favorites);
  assert.equal(legacy.next.settings.closeToTray, false);
  const cleared = await preview(snapshot([]));

  assert.deepEqual(cleared.next.settings.favorites, []);
  const reordered = snapshot([
    "tasks",
    "notes"
  ]);

  const plan = await preview(reordered);

  assert.deepEqual(plan.next.settings.favorites, reordered.settings.favorites);
  assert.equal(plan.preview.items.find(row => {
    return row.key === "settings";
  }).updated, 1);
  assert.throws(() => {
    verifySelection(plan, [
      "settings"
    ], snapshot([]), () => {
      return false;
    });
  }, /本机数据已变化/);
});

test("导入只覆盖明确提供的自动更新偏好，拒绝非布尔值", async () => {
  const local = snapshot([]);

  local.settings.autoCheckUpdates = false;
  const incoming = snapshot([]);

  delete incoming.settings.autoCheckUpdates;
  const old = await decodeExcel(await encodeExcel(incoming));

  assert.equal(planImport(local, old, "旧版.xlsx", true).next.settings.autoCheckUpdates, false);
  incoming.settings.autoCheckUpdates = true;
  const current = await decodeExcel(await encodeExcel(incoming));

  assert.equal(planImport(local, current, "当前.xlsx", true).next.settings.autoCheckUpdates, true);
  incoming.settings.autoCheckUpdates = "false";
  await assert.rejects(decodeExcel(await encodeExcel(incoming)), /自动检查更新设置无效/);
});
