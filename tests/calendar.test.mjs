/** 验证日历日期、日程读写与异常存档保护。 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  holiday
} from "@/modules/calendar/data/holidays";
import {
  newAppointment,
  readAppointments,
  saveAppointment,
  isAppointment
} from "@/modules/calendar/services";
import {
  chinaToday,
  monthGrid,
  solarDate
} from "@/modules/calendar/utils";

function storage(t, initial) {
  let stored = initial;

  const window = {
    deskHub: {
      readData: () => {
        return stored;
      },
      writeData(key, next) {
        assert.equal(key, "calendar");
        stored = structuredClone(next);
      }
    }
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: window
  });
  t.after(() => {
    delete globalThis.window;
  });
}

test("北京时间跨年后日期切换，月底与闰年跳转落在有效日期", t => {
  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now: Date.parse("2026-12-31T15:59:59Z")
  });
  assert.equal(chinaToday(), "2026-12-31");
  t.mock.timers.tick(1000);
  assert.equal(chinaToday(), "2027-01-01");
  assert.equal(solarDate("2024-01-31").nextMonth(1).toYmd(), "2024-02-29");
  assert.equal(solarDate("2024-02-29").nextMonth(12).toYmd(), "2025-02-28");
});

test("月历补齐整周，春节显示农历与调休，未收录年份不推测假期", () => {
  const days = monthGrid(2026, 2);

  const festival = days.find(day => {
    return day.key === "2026-02-17";
  });

  assert.equal(days.length % 7, 0);
  assert.equal(days[0].weekday, "星期一");
  assert.match(festival.festivals, /春节/);
  assert.equal(festival.status, "休");
  assert.equal(holiday(2026, 2, 28), "班");
  assert.equal(holiday(2027, 1, 31), "班");
  assert.equal(holiday(2027, 2, 13), "休");
  assert.equal(holiday(2027, 2, 14), "班");
  assert.equal(holiday(2027, 2, 15), "");
  assert.equal(holiday(2028, 1, 1), undefined);
});

test("新建、跨天编辑和删除日程，保存前的列表保持不变", async t => {
  storage(t, null);
  const draft = newAppointment("2026-12-31");

  draft.item.title = "  例会  ";
  const first = await saveAppointment(await readAppointments(), draft);

  const item = {
    ...first[0],
    date: "2027-01-01",
    time: "09:30"
  };

  assert.equal(first[0].title, "例会");
  const second = await saveAppointment(first, {
    action: "edit",
    item
  });

  assert.equal(first[0].date, "2026-12-31");
  assert.deepEqual(await readAppointments(), [
    item
  ]);
  await saveAppointment(second, {
    action: "delete",
    item
  });
  assert.deepEqual(await readAppointments(), []);
});

test("拒绝非法日期、时间与标题，损坏的日程不能被覆盖", async t => {
  const draft = newAppointment("2026-12-01");

  const item = {
    ...draft.item,
    title: "会".repeat(101)
  };

  storage(t, [
    item
  ]);
  assert.equal(isAppointment({
    ...item,
    date: "2026-02-29"
  }), false);
  assert.equal(isAppointment({
    ...item,
    time: "24:00"
  }), false);
  await assert.rejects(saveAppointment([], draft));
  await assert.rejects(saveAppointment([], {
    action: "create",
    item
  }));
  await assert.rejects(readAppointments(), /日程数据格式/u);
  assert.equal(isAppointment({
    ...item,
    title: " ".repeat(3)
  }), false);
  draft.item.title = "会".repeat(100);
  const items = await saveAppointment([], draft);

  assert.equal(items.length, 1);
});

test("重复编号和写入失败不会静默覆盖日程", async t => {
  const item = {
    ...newAppointment("2026-12-01").item,
    title: "项目复盘"
  };

  storage(t, [
    item,
    item
  ]);
  await assert.rejects(readAppointments(), /重复/);
  await assert.rejects(saveAppointment([
    item,
    item
  ], {
    action: "delete",
    item
  }));

  window.deskHub.writeData = () => {
    throw new Error("空间不足");
  };

  const previous = [
    item
  ];

  await assert.rejects(saveAppointment(previous, {
    action: "delete",
    item
  }), /空间不足/);
  assert.deepEqual(previous, [
    item
  ]);
});

test("未填写正文的日程可以补写长篇 Markdown、保留原始换行与插图路径并主动清空", async t => {
  const draft = newAppointment("2026-12-21");

  draft.item.title = "  会议纪要  ";
  storage(t, null);
  const old = await saveAppointment([], draft);

  assert.equal(Object.hasOwn(old[0], "subtitle"), false);
  draft.action = "edit";
  draft.item.subtitle = `\r\n    原文  \n${"分段记录\n".repeat(10_000)}![图](images/20261221153006.png)  \r\n`;
  const edited = await saveAppointment(old, draft);

  const restored = await readAppointments();

  assert.equal(restored[0].title, "会议纪要");
  assert.equal(restored[0].subtitle, draft.item.subtitle);
  draft.item.subtitle = "";
  const cleared = await saveAppointment(edited, draft);

  assert.equal(cleared[0].subtitle, "");
  draft.item.subtitle = null;
  await assert.rejects(saveAppointment(cleared, draft));
  assert.deepEqual(await readAppointments(), cleared);
});
