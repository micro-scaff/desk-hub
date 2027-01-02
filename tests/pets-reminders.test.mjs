/**
 * 在模拟时间下检查跨工具提醒、休息判定和再次提示的边界。
 */
import assert from "node:assert/strict";
import test from "node:test";

import agendaItems from "@/app/main/agendaItems";
import AgendaQueue from "@/modules/pets/reminders/domain/AgendaQueue";
import RestClock from "@/modules/pets/reminders/domain/RestClock";
import readOptions from "@/modules/pets/settings/readOptions";

const minute = 60_000;

test("时钟回拨到原截止时间之前仍保留延后的提醒，删除事项后不再补发", () => {
  const queue = new AgendaQueue(0);

  const tasks = [
    {
      type: "tasks",
      id: "a",
      at: minute,
      title: "提交"
    },
    {
      type: "tasks",
      id: "b",
      at: minute,
      title: "后续删除"
    }
  ];

  const due = queue.pollSources(tasks, undefined, minute, true);

  queue.decide(due, minute, true);
  assert.deepEqual(queue.pollSources(tasks, undefined, minute - 1, true), []);
  const retained = tasks.slice(0, 1);

  assert.deepEqual(queue.pollSources(retained, undefined, minute, true), []);
  assert.deepEqual(queue.pollSources(retained, undefined, 11 * minute, true), retained);
});

test("远期事项只扫描一次，变更来源、禁用、重新启用和延后仍按原时点检查", t => {
  const queue = new AgendaQueue(0);

  const scan = t.mock.method(queue, "poll");

  const tasks = [
    {
      id: "a",
      type: "tasks",
      at: minute,
      title: "提交"
    }
  ];

  for (let now = 0; now < minute; now += 1000) {
    assert.deepEqual(queue.pollSources(tasks, undefined, now, true), []);
  }

  assert.equal(scan.mock.callCount(), 1);
  assert.deepEqual(queue.pollSources(tasks, undefined, minute, true), tasks);
  queue.decide(tasks, minute, true);
  const renamed = [
    {
      ...tasks[0],
      title: "改名"
    }
  ];

  assert.deepEqual(queue.pollSources(renamed, undefined, 10 * minute, true), []);
  const before = scan.mock.callCount();

  assert.deepEqual(queue.pollSources(renamed, undefined, 11 * minute - 1, true), []);
  assert.equal(scan.mock.callCount(), before);
  assert.deepEqual(queue.pollSources(renamed, undefined, 11 * minute, true), renamed);
  assert.deepEqual(queue.pollSources(renamed, undefined, 12 * minute, false), []);
  assert.deepEqual(queue.pollSources(renamed, undefined, 13 * minute, true), []);
  const moved = [
    {
      ...renamed[0],
      at: 14 * minute
    }
  ];

  assert.deepEqual(queue.pollSources(moved, undefined, 14 * minute, true), moved);
});

test("待办使用设备时间，日程使用北京时间，排除全天、已完成和未指定时间的记录", () => {
  const appointment = {
    id: "a",
    date: "2026-01-02",
    time: "10:30",
    title: "讨论",
    subtitle: "正文不应传入提醒"
  };

  const task = {
    id: "b",
    due: "2026-01-02T10:30",
    title: "提交",
    done: false
  };

  assert.deepEqual(agendaItems("calendar", [
    appointment,
    {
      ...appointment,
      id: "b",
      time: ""
    }
  ]), [
    {
      type: "calendar",
      id: "a",
      at: Date.UTC(2026, 0, 2, 2, 30),
      title: "讨论"
    }
  ]);
  assert.deepEqual(agendaItems("tasks", [
    task,
    {
      ...task,
      id: "d",
      done: true
    },
    {
      ...task,
      id: "f",
      due: ""
    }
  ]), [
    {
      type: "tasks",
      id: "b",
      at: new Date(2026, 0, 2, 10, 30).getTime(),
      title: "提交"
    }
  ]);
  assert.deepEqual(readOptions(), {
    care: true,
    tasks: true,
    calendar: true,
    rest: false,
    showTitle: true
  });
  assert.equal(readOptions({
    rest: "yes"
  }).rest, false);
});

test("启动不补旧事项，截图后合并，延后时删除与改期分别生效", () => {
  const queue = new AgendaQueue(1000);

  const task = {
    type: "tasks",
    id: "1",
    title: "提交",
    at: 1200
  };

  const event = {
    type: "calendar",
    id: "1",
    title: "会议",
    at: 1300
  };

  const history = {
    ...task,
    id: "old",
    at: 999
  };

  const list = [
    task,
    event,
    history
  ];

  assert.deepEqual(queue.poll(list, 1100, true), []);
  queue.poll(list, 1250, true);
  const merged = queue.poll(list, 1400, true);

  assert.deepEqual(merged, [
    task,
    event
  ]);
  queue.decide(merged, 1400, true);
  assert.deepEqual(queue.poll(list, 1400 + minute * 10 - 1, true), []);
  assert.deepEqual(queue.poll([
    event
  ], 1400 + minute * 10, true), [
    event
  ]);
  queue.decide([
    event
  ], 1400 + minute * 10, true);
  const moved = {
    ...event,
    at: 1500 + minute * 21
  };

  assert.deepEqual(queue.poll([
    moved
  ], 1400 + minute * 20, true), []);
  assert.deepEqual(queue.poll([
    moved
  ], moved.at, true), [
    moved
  ]);
  queue.decide([
    moved
  ], moved.at, false);
  assert.deepEqual(queue.poll([
    moved
  ], moved.at + 5000, true), []);
});

test("无可用宠物或工具关闭时不补发，时钟回拨不重复", () => {
  const queue = new AgendaQueue(0);

  const item = {
    type: "calendar",
    id: "item",
    title: "会议",
    at: minute
  };

  assert.deepEqual(queue.poll([
    item
  ], minute, false), []);
  assert.deepEqual(queue.poll([
    item
  ], 2 * minute, true), []);
  assert.deepEqual(queue.poll([
    item
  ], 1, true), []);
  assert.deepEqual(queue.poll([
    item
  ], minute, true), []);
});

test("空闲时启动不追溯，短暂阅读不清零，阈值时暂时无操作则等回来再提示", () => {
  const clock = new RestClock();

  clock.sample(0, 2 * minute);
  clock.sample(minute, 3 * minute);
  clock.sample(2 * minute, 0);
  assert.equal(clock.sample(40 * minute, 2 * minute), false);
  assert.equal(clock.sample(41 * minute, 0), false);
  assert.equal(clock.sample(42 * minute, minute), false);
  assert.equal(clock.sample(43 * minute, 0), true);
  clock.decide(true);
  assert.equal(clock.sample(53 * minute - 1, 0), false);
  assert.equal(clock.sample(53 * minute, 0), true);
  assert.equal(clock.later, false);
  clock.decide(true);
  assert.equal(clock.sample(70 * minute, 0), false);
});

test("休息满五分钟撤销延后，接受后不会反复提醒", () => {
  const clock = new RestClock();

  clock.sample(0, 0);
  assert.equal(clock.sample(40 * minute, 0), true);
  clock.decide(true);
  clock.sample(45 * minute, 5 * minute);
  assert.equal(clock.sample(50 * minute, 0), false);
  assert.equal(clock.sample(90 * minute, 0), true);
  assert.equal(clock.later, true);
  clock.decide(false);
  assert.equal(clock.sample(190 * minute, 0), false);
  clock.reset();
  assert.equal(clock.sample(191 * minute, 0), false);
});

test("短时锁屏暂停进度，空闲和休眠连在一起达到五分钟后重置", () => {
  const clock = new RestClock();

  clock.sample(0, 0);
  clock.sample(30 * minute, 0);
  clock.pause(30 * minute);
  clock.resume(32 * minute);
  clock.sample(32 * minute, 0);
  assert.equal(clock.sample(40 * minute, 0), false);
  assert.equal(clock.sample(42 * minute, 0), true);
  clock.sample(44 * minute, 2 * minute);
  clock.pause(44 * minute);
  clock.resume(47 * minute);
  assert.equal(clock.sample(47 * minute, 0), false);
  assert.equal(clock.sample(87 * minute - 1, 0), false);
});
