import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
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

test("旧 Excel 缺少全部文档转换工具时，保留本机开关，其他设置和待办仍可迁移", async () => {
  const base = snapshot();

  base.settings.enabled["word-pdf"] = false;
  base.settings.enabled["pdf-images"] = false;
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
  delete before.settings.enabled["pdf-images"];
  delete before.settings.appearance.sidebarMode;
  const old = await decodeExcel(await encodeExcel(before));

  const {
    next
  } = planImport(base, old, "old.xlsx", true);

  assert.equal(next.settings.enabled["word-pdf"], false);
  assert.equal(next.settings.enabled["word-images"], true);
  assert.equal(next.settings.enabled["ppt-images"], true);
  assert.equal(next.settings.enabled["pdf-images"], false);
  assert.equal(next.settings.enabled.scan, false);
  assert.deepEqual(next.tasks, before.tasks);
});

test("旧 Excel 仅缺少 PDF 转图片时保留本机开关，并合并其他转换设置", async () => {
  const base = snapshot();

  base.settings.enabled["pdf-images"] = false;
  const incoming = snapshot();

  delete incoming.settings.enabled["pdf-images"];
  incoming.settings.enabled["word-images"] = false;
  const file = await decodeExcel(await encodeExcel(incoming));

  assert.ok(!Object.hasOwn(file.settings.enabled, "pdf-images"));
  const {
    next
  } = planImport(base, file, "old.xlsx", true);

  assert.equal(next.settings.enabled["pdf-images"], false);
  assert.equal(next.settings.enabled["word-images"], false);
});

test("新 Excel 可关闭 PDF 转图片，非布尔值不能冒充缺失的开关", async () => {
  const incoming = snapshot();

  incoming.settings.enabled["pdf-images"] = false;
  const file = await decodeExcel(await encodeExcel(incoming));

  assert.equal(planImport(snapshot(), file, "new.xlsx", true).next.settings.enabled["pdf-images"], false);
  incoming.settings.enabled["pdf-images"] = "false";
  await assert.rejects(async () => {
    await decodeExcel(await encodeExcel(incoming));
  }, /设置数据/);
});

test("当前版本导出的设置正常合并，损坏的开关不能冒充旧版", async () => {
  const incoming = snapshot();

  incoming.settings.enabled["ppt-images"] = false;
  const file = await decodeExcel(await encodeExcel(incoming));

  assert.equal(planImport(snapshot(), file, "new.xlsx", true).next.settings.enabled["ppt-images"], false);
  delete incoming.settings.enabled["word-images"];
  await assert.rejects(async () => {
    await decodeExcel(await encodeExcel(incoming));
  }, /设置数据/);
  delete incoming.settings.enabled["ppt-images"];
  delete incoming.settings.enabled["word-pdf"];
  delete incoming.settings.enabled.scan;
  await assert.rejects(async () => {
    await decodeExcel(await encodeExcel(incoming));
  }, /设置数据/);
});
