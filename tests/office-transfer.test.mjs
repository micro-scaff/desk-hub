import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeCsv,
  encodeCsv
} from "@/app/main/transfer/csv";
import planImport from "@/app/main/transfer/planImport";
import {
  defaultSettings
} from "@/settings/schema";

function snapshot() {
  return {
    settings: defaultSettings(true),
    tasks: [],
    notes: [],
    calendar: [],
    pets: null
  };
}

test("旧 CSV 缺少全部文档转换工具时，保留本机开关，其他设置和待办仍可迁移", () => {
  const base = snapshot();

  base.settings.enabled["word-pdf"] = false;
  const before = snapshot();

  before.settings.enabled.scan = false;
  before.tasks.push({
    title: "旧版记录",
    id: "a1",
    due: "",
    done: false
  });
  delete before.settings.enabled["word-pdf"];
  delete before.settings.enabled["word-images"];
  delete before.settings.enabled["ppt-images"];
  delete before.settings.appearance.sidebarMode;
  const old = decodeCsv(encodeCsv(before));

  const {
    next
  } = planImport(base, old, "old.csv", true);

  assert.equal(next.settings.enabled["word-pdf"], false);
  assert.equal(next.settings.enabled["word-images"], true);
  assert.equal(next.settings.enabled["ppt-images"], true);
  assert.equal(next.settings.enabled.scan, false);
  assert.deepEqual(next.tasks, before.tasks);
});

test("当前版本导出的设置正常合并，损坏的开关不能冒充旧版", () => {
  const incoming = snapshot();

  incoming.settings.enabled["ppt-images"] = false;
  const file = decodeCsv(encodeCsv(incoming));

  assert.equal(planImport(snapshot(), file, "new.csv", true).next.settings.enabled["ppt-images"], false);

  delete incoming.settings.enabled["word-images"];
  assert.throws(() => {
    decodeCsv(encodeCsv(incoming));
  }, /设置数据/);
  delete incoming.settings.enabled["ppt-images"];
  delete incoming.settings.enabled["word-pdf"];
  delete incoming.settings.enabled.scan;
  assert.throws(() => {
    decodeCsv(encodeCsv(incoming));
  }, /设置数据/);
});
