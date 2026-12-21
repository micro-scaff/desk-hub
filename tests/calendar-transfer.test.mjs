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

const empty = encodeCsv(snapshot());

test("无正文的日程沿用原 CSV 格式，带正文时只扩展其他数据列", () => {
  const legacy = encodeCsv(snapshot(original));

  assert.equal(legacy.slice(empty.length), "1,日程,\"a\",\"会议\",\"2026-12-21\",\"09:05\",,,,,,\r\n");
  assert.deepEqual(decodeCsv(legacy), snapshot(original));

  const data = snapshot(original, {
    ...original,
    id: "b",
    subtitle
  }, {
    ...original,
    id: "c",
    subtitle: ""
  });

  const csv = encodeCsv(data);

  assert.equal(csv.split("\r\n").length, 6);
  assert.deepEqual(decodeCsv(csv), data);
});

test("日程扩展列拒绝非字符串、未知字段和覆盖已有列的额外键", () => {
  for (const payload of [
    "null",
    "[]",
    "{}",
    "{\"subtitle\":123}",
    "{\"subtitle\":null}",
    "{\"subtitle\":[\"片段\"]}",
    "{\"unknown\":\"附加字段\"}",
    "{\"subtitle\":\"正文\",\"id\":\"替换编号\"}",
    "{\"subtitle\":\"正文\",\"__proto__\":{\"title\":\"替换标题\"}}"
  ]) {
    const cell = `"${payload.replaceAll("\"", "\"\"")}"`;

    assert.throws(() => {
      decodeCsv(`${empty}1,日程,a,会议,2026-12-21,09:05,,,,,,${cell}`);
    }, /CSV/);
  }
});

test("相同编号只在 CSV 明确提供正文时更新正文，重复迁移没有变化", () => {
  const existing = snapshot({
    ...original,
    subtitle
  });

  function preview(item) {
    const incoming = decodeCsv(encodeCsv(snapshot(item)));

    return planImport(existing, incoming, "日程.csv", false);
  }

  const old = preview({
    ...original,
    title: "旧版日程"
  });

  assert.equal(old.next.calendar[0].title, "旧版日程");
  assert.equal(old.next.calendar[0].subtitle, subtitle);
  assert.equal(preview(original).preview.items[1].updated, 0);

  for (const value of [
    "",
    "  最新记录  \n"
  ]) {
    const plan = preview({
      ...original,
      subtitle: value
    });

    assert.equal(plan.preview.items[1].updated, 1);
    assert.equal(plan.next.calendar[0].subtitle, value);
    const same = decodeCsv(encodeCsv(plan.next));

    assert.equal(planImport(plan.next, same, "日程.csv", false).preview.items[1].updated, 0);
  }

  const added = planImport(snapshot(), decodeCsv(encodeCsv(existing)), "日程.csv", false);

  assert.deepEqual(added.next.calendar, existing.calendar);
  assert.equal(existing.calendar[0].subtitle, subtitle);
});
