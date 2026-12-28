/* eslint-disable no-await-in-loop -- 逐项读写工作簿，限制内存占用并按顺序验证存档。 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";
import {
  defaultSettings,
  parseSettings
} from "@/settings/schema";

function snapshot(sidebarMode) {
  const settings = defaultSettings(true);

  settings.appearance.sidebarMode = sidebarMode;

  return {
    settings,
    calendar: [],
    tasks: [],
    notes: [],
    pets: null
  };
}

test("新安装和旧设置使用图标侧边栏，保存名称模式后重新读取保留外观和收藏顺序", () => {
  for (const mac of [
    false,
    true
  ]) {
    const prefs = defaultSettings(mac);

    assert.equal(prefs.appearance.sidebarMode, "icons");
    delete prefs.appearance.sidebarMode;
    prefs.appearance.mode = "dark";
    prefs.appearance.primaryColor = "#123456";
    prefs.favorites.reverse();
    const parsed = parseSettings(prefs, mac);

    assert.equal(parsed.appearance.sidebarMode, "icons");
    parsed.appearance.sidebarMode = "labels";
    prefs.appearance.sidebarMode = "labels";
    const saved = JSON.stringify(parsed);

    assert.deepEqual(parseSettings(JSON.parse(saved), mac), prefs);
    assert.equal(defaultSettings(mac).appearance.sidebarMode, "icons");
  }
});
test("无效的侧边栏设置在本机退回图标，迁移文件中则拒绝导入", async () => {
  for (const value of [
    null,
    true,
    1,
    "expanded",
    [
      "labels"
    ]
  ]) {
    const file = snapshot(value);

    assert.deepEqual(parseSettings(file.settings, true), defaultSettings(true));
    await assert.rejects(async () => {
      await decodeExcel(await encodeExcel(file));
    }, /侧边栏显示方式无效/u);
  }
});
test("旧版 Excel 缺少侧边栏显示方式时仅合并已有外观字段", async () => {
  const local = snapshot("labels");

  const legacy = snapshot(undefined);

  legacy.settings.appearance.mode = "light";
  legacy.settings.appearance.primaryColor = "#123456";
  const file = await decodeExcel(await encodeExcel(legacy));

  assert.ok(!Object.hasOwn(file.settings.appearance, "sidebarMode"));
  assert.deepEqual(planImport(local, file, "旧版.xlsx", true).next.settings.appearance, {
    mode: "light",
    primaryColor: "#123456",
    sidebarMode: "labels"
  });
});
test("Excel 可双向切换侧边栏模式，重复导入不再标记设置变更", async () => {
  for (const mode of [
    "labels",
    "icons"
  ]) {
    const local = snapshot(mode === "labels" ? "icons" : "labels");

    const file = await decodeExcel(await encodeExcel(snapshot(mode)));

    const plan = planImport(local, file, "外观.xlsx", true);

    function changes(result) {
      return result.preview.items.find(row => {
        return row.key === "settings";
      }).updated;
    }

    assert.equal(changes(plan), 1);
    assert.equal(plan.next.settings.appearance.sidebarMode, mode);
    assert.equal(changes(planImport(plan.next, file, "外观.xlsx", true)), 0);
  }
});
