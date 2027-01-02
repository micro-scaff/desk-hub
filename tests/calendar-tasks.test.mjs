/** 验证待办期限格式、时区换算和日历分组。 */
import assert from "node:assert/strict";
import test from "node:test";

import groupTasks from "@/modules/calendar/utils/groupTasks";
import formatDeadline from "@/modules/tasks/utils/formatDeadline";
import localDeadline from "@/modules/tasks/utils/localDeadline";
import parseTasks from "@/modules/tasks/utils/parseTasks";
import quickDeadline from "@/modules/tasks/utils/quickDeadline";

function task(id, due, done = false) {
  return Object.freeze({
    id,
    title: `待办 ${id}`,
    due,
    done
  });
}

function timezone(t, zone) {
  const previous = process.env.TZ;

  process.env.TZ = zone;
  t.after(() => {
    if (previous === undefined) {
      delete process.env.TZ;
    } else {
      process.env.TZ = previous;
    }
  });
}

test("每个截止日分别统计完成状态，同状态按实际时间稳定排列，不修改原记录和顺序", () => {
  const tasks = Object.freeze([
    task("a", "2026-04-09T11:15", true),
    task("b", "2026-04-09T11:15:59"),
    task("c", "2026-04-09T08:30", true),
    task("d", "2026-04-09T11:15:01"),
    task("e", "2026-04-09T11:15:01"),
    task("f", "2026-04-10T01:05", true)
  ]);

  const days = groupTasks(tasks);

  assert.equal(days.size, 2);
  const day = days.get("2026-04-09");

  assert.equal(day.pending, 3);
  assert.equal(day.done, 2);
  assert.deepEqual(day.items.map(item => {
    return item.task.id;
  }), [
    "d",
    "e",
    "b",
    "c",
    "a"
  ]);
  assert.equal(day.items[0].task, tasks[3]);
  assert.equal(tasks[0].id, "a");
  assert.deepEqual(days.get("2026-04-10"), {
    pending: 0,
    done: 1,
    items: [
      {
        task: tasks[5],
        time: "01:05"
      }
    ]
  });
});

test("跨年时分别处理本地时间、UTC 和偏移时区，日期与待办列表一致", t => {
  timezone(t, "Asia/Shanghai");
  const days = groupTasks([
    task("local", "2026-12-31T23:52"),
    task("utc", "2026-12-31T16:07:00Z"),
    task("offset", "2027-01-01T00:55:00+09:00")
  ]);

  const today = days.get("2026-12-31");

  const next = days.get("2027-01-01");

  assert.equal(today.pending, 2);
  assert.equal(next.pending, 1);
  assert.equal(today.items[0].time, "23:52");
  assert.equal(today.items[1].time, "23:55");
  assert.equal(next.items[0].time, "00:07");
  const now = Date.parse("2026-12-31T15:30");

  assert.equal(formatDeadline(next.items[0].task.due, now), `明天 ${next.items[0].time}`);
});

test("拒绝纯日期和不存在的日期，保留分钟、秒和时区偏移", () => {
  for (const due of [
    "2027-01-01",
    "2027-02-29T10:00",
    "2027-01-01T24:00",
    "2027/01/01 10:00"
  ]) {
    assert.throws(() => {
      parseTasks([
        task("invalid", due)
      ]);
    }, /待办数据格式/u);
  }

  const valid = [
    task("local", "2028-02-29T10:00"),
    task("utc", "2027-01-01T00:00:00.000Z"),
    task("offset", "2026-11-01T01:10-05:00")
  ];

  assert.deepEqual(parseTasks(valid), valid);
});

test("夏令时回拨后时钟显示较早的待办可能实际更晚到期", t => {
  timezone(t, "America/New_York");
  const days = groupTasks([
    task("second", "2026-11-01T01:10:00-05:00"),
    task("first", "2026-11-01T01:45:00-04:00")
  ]);

  const day = days.get("2026-11-01");

  assert.equal(day.items[0].task.id, "first");
  assert.equal(day.items[0].time, "01:45");
  assert.equal(day.items[1].time, "01:10");
});

test("回拨时的快捷提醒按实际经过时间计算，重复时段再次编辑保留当地时分", t => {
  timezone(t, "America/New_York");
  const now = Date.parse("2026-11-01T01:55:42-04:00");

  const due = quickDeadline("15 分钟后", now);

  assert.equal(due, "2026-11-01T01:10-05:00");
  assert.equal(Date.parse(due), Date.parse("2026-11-01T06:10Z"));
  assert.equal(Date.parse(quickDeadline("1 小时后", now)), Date.parse("2026-11-01T06:55Z"));
  assert.equal(quickDeadline("明天 09:00", now), "2026-11-02T09:00");
  assert.equal(formatDeadline(due, now), "今天 01:10");
  assert.equal(localDeadline(new Date(due)), due);
  assert.equal(localDeadline(new Date(due), "2026-11-01T01:25"), "2026-11-01T01:25-05:00");
  assert.equal(localDeadline(new Date(due), "2026-11-01T00:25"), "2026-11-01T00:25");
  assert.equal(localDeadline(new Date(due), "2026-11-02T01:25"), "2026-11-02T01:25");
});

test("夏令时前进和回拨半小时都保留正确的本地分钟", t => {
  timezone(t, "Australia/Lord_Howe");
  const now = Date.parse("2026-04-05T01:55:32+11:00");

  const due = quickDeadline("15 分钟后", now);

  assert.equal(due, "2026-04-05T01:40+10:30");
  assert.equal(Date.parse(due), Date.parse("2026-04-04T15:10Z"));
  assert.equal(quickDeadline("15 分钟后", Date.parse("2026-10-04T01:55+10:30")), "2026-10-04T02:40");
});

test("修改日期、切换完成状态或删除待办后，重新汇总不会残留旧日期与计数", () => {
  const initial = task("one", "2026-03-30T18:00");

  const before = groupTasks([
    initial
  ]);

  const moved = groupTasks([
    {
      ...initial,
      due: "2026-04-01T08:30",
      done: true
    }
  ]);

  assert.equal(moved.has("2026-03-30"), false);
  assert.equal(moved.get("2026-04-01").done, 1);
  assert.equal(moved.get("2026-04-01").pending, 0);
  assert.equal(before.get("2026-03-30").pending, 1);
  assert.equal(groupTasks([]).size, 0);
});

test("未设置截止时间、清空截止时间或日期无效时跳过，不从描述推断时间", () => {
  const days = groupTasks([
    task("none", ""),
    task("invalid", "2026-13-31T17:30", true),
    task("text", "明天"),
    {
      ...task("cleared", "2026-01-01T09:00"),
      due: "",
      description: "明天开会，2026-09-01T09:00"
    }
  ]);

  assert.equal(days.size, 0);
});
