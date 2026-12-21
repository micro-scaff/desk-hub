import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeCsv,
  encodeCsv
} from "@/app/main/transfer/csv";
import planImport from "@/app/main/transfer/planImport";
import {
  buildTask,
  parseTasks
} from "@/modules/tasks/utils";
import {
  defaultSettings
} from "@/settings/schema";

const description = "\n## 检查清单  \r\n- [x] \"核对,记录\"\n![原图](images/20261221163012.png)\n\n    内容  ";

const task = {
  id: "tasks-1",
  title: "待办",
  done: true,
  due: "2026-12-25T09:35"
};

function snapshot(...tasks) {
  return {
    settings: defaultSettings(false),
    calendar: [],
    tasks,
    notes: [],
    pets: null
  };
}

test("标题快速添加保持旧结构，Markdown 描述独立于标题和截止时间", () => {
  const quick = buildTask(undefined, "  速记  ", "", "");

  assert.ok(quick.id);
  assert.deepEqual(quick, {
    id: quick.id,
    title: "速记",
    done: false,
    due: ""
  });
  const long = description.repeat(1000);

  const edited = buildTask(task, "  交付  ", "", long);

  assert.deepEqual(edited, {
    id: task.id,
    title: "交付",
    due: "",
    description: long,
    done: true
  });
  assert.equal(buildTask(edited, edited.title, task.due, "").description, "");
  assert.deepEqual(parseTasks([
    quick,
    edited
  ]), [
    quick,
    edited
  ]);
  assert.equal(Object.hasOwn(task, "description"), false);
});

test("待办 CSV 仅接受字符串描述，未知字段不能覆盖原编号、状态或日期", () => {
  const plain = encodeCsv(snapshot(task));

  assert.ok(plain.endsWith("1,待办,\"tasks-1\",\"待办\",,,\"2026-12-25T09:35\",是,,,,\r\n"));
  assert.deepEqual(decodeCsv(plain), snapshot(task));

  for (const value of [
    null,
    false,
    0,
    [],
    {}
  ]) {
    const invalid = {
      ...task,
      description: value
    };

    assert.throws(() => {
      parseTasks([
        invalid
      ]);
    }, /待办/);
    assert.throws(() => {
      decodeCsv(encodeCsv(snapshot(invalid)));
    }, /CSV/);
  }

  for (const changed of [
    {
      subtitle: "不属于待办"
    },
    {
      description,
      id: "tasks-2"
    },
    {
      description,
      done: false
    }
  ]) {
    const raw = JSON.stringify(changed).replaceAll("\"", "\"\"");

    assert.throws(() => {
      decodeCsv(`${plain.slice(0, -2)}"${raw}"`);
    }, /CSV/);
  }
});

test("旧待办 CSV 合并保留本机描述，正文更新和主动清空均可迁移", () => {
  const local = snapshot({
    ...task,
    description
  });

  const legacy = snapshot({
    ...task,
    done: false
  });

  const before = planImport(local, decodeCsv(encodeCsv(legacy)), "旧.csv", false);

  assert.equal(before.next.tasks[0].description, description);
  assert.equal(before.next.tasks[0].done, false);

  for (const next of [
    "",
    "  新版  \n"
  ]) {
    const edited = snapshot({
      ...task,
      description: next
    });

    const incoming = decodeCsv(encodeCsv(edited));

    const plan = planImport(local, incoming, "更新.csv", false);

    assert.equal(plan.preview.items[0].updated, 1);
    assert.deepEqual(plan.next.tasks, edited.tasks);
    assert.equal(planImport(plan.next, incoming, "更新.csv", false).preview.items[0].updated, 0);
  }

  assert.deepEqual(decodeCsv(encodeCsv(local)), local);
  assert.equal(local.tasks[0].description, description);
});
