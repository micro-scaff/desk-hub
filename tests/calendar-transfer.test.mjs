/* eslint-disable no-await-in-loop -- 逐项读写工作簿，限制内存占用并按顺序验证存档。 */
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

import editWorkbook from "./helpers/editWorkbook.mjs";

const original = {
  id: "a",
  date: "2026-12-21",
  time: "09:05",
  title: "会议"
};

const subtitle = "\r\n  # 标题, \"记录\"  \r\n\t代码\n![图](images/20261221090530.png)\n=1+1  \t";

function snapshot(...calendar) {
  return {
    settings: defaultSettings(false),
    tasks: [],
    notes: [],
    pets: null,
    calendar
  };
}

test("日程 Excel 保留正文缺省、明确空文本和 Markdown 原文", async () => {
  const data = snapshot(original, {
    ...original,
    id: "b",
    subtitle
  }, {
    ...original,
    id: "c",
    subtitle: ""
  });

  assert.deepEqual(await decodeExcel(await encodeExcel(data)), data);
});

test("日程拒绝正文类型错误及无效日期，错误指出原始行", async () => {
  const data = await encodeExcel(snapshot(original));

  for (const value of [
    123,
    true,
    {
      formula: "1+1"
    }
  ]) {
    const changed = await editWorkbook(data, book => {
      book.getWorksheet("日程").getCell("E3").value = value;
    });

    await assert.rejects(decodeExcel(changed), /日程第 3 行/);
  }

  const changed = await editWorkbook(data, book => {
    book.getWorksheet("日程").getCell("F3").value = "2026-02-30";
  });

  await assert.rejects(decodeExcel(changed), /日程第 3 行/);
});

test("相同编号只在 Excel 明确提供正文时更新正文，重复迁移没有变化", async () => {
  const existing = snapshot({
    ...original,
    subtitle
  });

  async function preview(item) {
    const incoming = await decodeExcel(await encodeExcel(snapshot(item)));

    return planImport(existing, incoming, "日程.xlsx", false);
  }

  const old = await preview({
    ...original,
    title: "旧版日程"
  });

  assert.equal(old.next.calendar[0].title, "旧版日程");
  assert.equal(old.next.calendar[0].subtitle, subtitle);
  const unchanged = await preview(original);

  assert.equal(unchanged.preview.items[1].updated, 0);

  for (const value of [
    "",
    "  最新记录  \n"
  ]) {
    const plan = await preview({
      ...original,
      subtitle: value
    });

    assert.equal(plan.preview.items[1].updated, 1);
    assert.equal(plan.next.calendar[0].subtitle, value);
    const same = await decodeExcel(await encodeExcel(plan.next));

    assert.equal(planImport(plan.next, same, "日程.xlsx", false).preview.items[1].updated, 0);
  }

  const added = planImport(snapshot(), await decodeExcel(await encodeExcel(existing)), "日程.xlsx", false);

  assert.deepEqual(added.next.calendar, existing.calendar);
  assert.equal(existing.calendar[0].subtitle, subtitle);
});
