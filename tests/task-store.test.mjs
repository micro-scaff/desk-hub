import assert from "node:assert/strict";
import test from "node:test";
import {
  setImmediate
} from "node:timers/promises";

import taskStore from "@/modules/tasks/services/taskStore";
import {
  buildTask
} from "@/modules/tasks/utils";

import setup from "./helpers/taskStore.mjs";

const snapshot = taskStore.getSnapshot;

const first = {
  id: "a",
  title: "会议",
  due: "2026-12-21T12:00",
  done: false,
  description: "![图](images/20261221113000.png)"
};

const completed = {
  ...first,
  done: true
};

async function respond(request, value) {
  request.resolve(value ? [
    value
  ] : null);
  await setImmediate();
}

test("待办和日历只读取一次，完成、编辑和删除都发布同一份已保存的列表", async t => {
  const {
    subscribe, imports, reads, writes
  } = setup(t);

  const tasks = subscribe();

  const calendar = subscribe();

  assert.equal(imports.size, 1);
  assert.equal(reads.length, 1);
  assert.equal(await snapshot().save(first), false);
  await respond(reads[0], first);
  const before = snapshot();

  const saving = before.save(completed);

  assert.equal(snapshot().busy, true);
  assert.equal(snapshot().items, before.items);
  assert.equal(await before.remove(first), false);
  assert.equal(await snapshot().save(first), false);
  assert.equal(writes.length, 1);
  writes[0].resolve();
  assert.equal(await saving, true);
  assert.deepEqual(snapshot().items, [
    completed
  ]);
  assert.equal(before.items[0].done, false);
  assert.equal(await before.save(first), false);
  assert.equal(await before.remove(first), false);

  const [
    current
  ] = snapshot().items;

  const edit = snapshot().save(buildTask(current, "改标题", current.due, current.description));

  assert.equal(writes[1].data[0].done, true);
  assert.equal(writes[1].data[0].description, first.description);
  writes[1].resolve();
  assert.equal(await edit, true);

  const deleting = snapshot().remove(snapshot().items[0]);

  writes[2].resolve();
  assert.equal(await deleting, true);
  assert.deepEqual(snapshot().items, []);
  assert.equal(tasks.seen.length, 7);
  assert.equal(calendar.seen.length, tasks.seen.length);

  for (const [
    i,
    seen
  ] of tasks.seen.entries()) {
    assert.equal(seen, calendar.seen[i]);
  }
});

test("读失败保持禁写，重试成功后写失败不影响原列表，可继续保存", async t => {
  const {
    subscribe, reads, writes
  } = setup(t);

  subscribe();
  await respond(reads[0], {});
  const failed = snapshot();

  assert.match(failed.message, /格式有误/);
  assert.equal(failed.busy, true);
  assert.equal(await failed.save(first), false);
  failed.retry();
  failed.retry();
  assert.equal(reads.length, 2);
  await respond(reads[1], null);

  const attempt = snapshot().save(first);

  writes[0].reject(new Error("磁盘空间不足"));
  assert.equal(await attempt, false);
  assert.equal(snapshot().message, "磁盘空间不足");
  assert.equal(snapshot().busy, false);
  assert.deepEqual(snapshot().items, []);
  assert.equal(snapshot().retry, undefined);
  const saving = snapshot().save(first);

  writes[1].resolve();
  assert.equal(await saving, true);
  assert.equal(snapshot().message, "");
  assert.deepEqual(snapshot().items, [
    first
  ]);
});

test("导入后仅待办重新挂载时仍由日历持有订阅，过期读取不能回滚新数据", async t => {
  const {
    subscribe, imported, reads, imports
  } = setup(t);

  const tasks = subscribe();

  subscribe();
  imported("calendar", "settings");
  assert.equal(reads.length, 1);
  imported("tasks");
  tasks.off();
  subscribe();
  assert.equal(reads.length, 2);
  assert.equal(imports.size, 1);
  await respond(reads[1], completed);
  const latest = snapshot();

  reads[0].reject(new Error("导入前的读取失败"));
  await setImmediate();
  assert.equal(snapshot(), latest);
  assert.equal(snapshot().items[0].done, true);
});

test("写入期间的导入统一等待写完成，再读一次存档，不发布旧写入结果", async t => {
  const {
    subscribe, imported, reads, writes
  } = setup(t);

  const calendar = subscribe();

  await respond(reads[0], null);
  const pending = snapshot().save(first);

  imported("tasks");
  imported("tasks");
  assert.equal(reads.length, 1);
  writes[0].resolve();
  assert.equal(await pending, false);
  assert.equal(reads.length, 2);
  assert.equal(snapshot().busy, true);
  await respond(reads[1], completed);
  assert.equal(calendar.seen.length, 3);
  assert.equal(snapshot().items[0].done, true);
});

test("停用时不发起读写，最后一页离开后释放监听，再挂载等旧写入结束再读取", async t => {
  const {
    subscribe, imports, writes, reads
  } = setup(t);

  const disabled = taskStore.getDisabledSnapshot();

  assert.equal(disabled.busy, false);
  assert.equal(await disabled.save(first), false);
  assert.equal(imports.size + reads.length + writes.length, 0);
  const original = subscribe();

  await respond(reads[0], null);
  const old = snapshot().save(first);

  original.off();
  assert.equal(imports.size, 0);
  subscribe();
  assert.equal(reads.length, 1);
  writes[0].reject(new Error("旧写入失败"));
  assert.equal(await old, false);
  await respond(reads[1], completed);
  assert.equal(snapshot().items[0].done, true);
  assert.equal(taskStore.getDisabledSnapshot(), disabled);
});
