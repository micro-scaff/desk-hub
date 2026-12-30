/**
 * 滚动截图默认关闭，已有用户及迁移文件中的显式开关仍然生效。
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  defaultSettings,
  parseSettings
} from "@/settings/schema";
import {
  toolIds
} from "@/shared/contracts/tools";
import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";

test("两个平台的新用户默认关闭滚动截图，其他工具仍默认启用", () => {
  for (const mac of [
    true,
    false
  ]) {
    const settings = defaultSettings(mac);

    assert.equal(settings.enabled.scroll, false);
    assert.ok(toolIds.filter(id => {
      return id !== "scroll";
    }).every(id => {
      return settings.enabled[id];
    }));
    assert.equal(parseSettings(null, mac).enabled.scroll, false);
    assert.equal(parseSettings({
      enabled: {}
    }, mac).enabled.scroll, false);
    assert.equal(parseSettings({
      enabled: {
        scroll: true
      }
    }, mac).enabled.scroll, true);
    assert.equal(parseSettings({
      enabled: {
        scroll: false
      }
    }, mac).enabled.scroll, false);
  }
});

test("已有数据和 Excel 中明确开启的滚动截图不会被新默认值覆盖", async () => {
  const base = {
    settings: defaultSettings(false),
    tasks: [],
    calendar: [],
    notes: [],
    pets: null
  };

  const existing = {
    ...base,
    settings: {
      ...base.settings,
      enabled: {
        ...base.settings.enabled,
        scroll: true
      }
    }
  };

  const file = await decodeExcel(await encodeExcel(existing));

  assert.equal(file.settings.enabled.scroll, true);
  assert.equal(planImport(base, file, "已开启.xlsx", false).next.settings.enabled.scroll, true);
  assert.equal(parseSettings(existing.settings, false).enabled.scroll, true);
});
