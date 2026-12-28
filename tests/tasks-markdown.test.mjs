/* eslint-disable no-await-in-loop -- 逐项读写工作簿，限制内存占用并按顺序验证存档。 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeExcel,
  encodeExcel
} from "@/app/main/transfer/excel";
import planImport from "@/app/main/transfer/planImport";
import {
  buildTask,
  parseTasks
} from "@/modules/tasks/utils";
import {
  defaultSettings
} from "@/settings/schema";

import editWorkbook from "./helpers/editWorkbook.mjs";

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
test("待办 Excel 仅接受字符串描述，列类型及表头不能被额外字段覆盖", async () => {
  const plain = await encodeExcel(snapshot(task));

  assert.deepEqual(await decodeExcel(plain), snapshot(task));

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
    await assert.rejects(encodeExcel(snapshot(invalid)), /字段类型无效/);
  }

  for (const value of [
    123,
    true,
    {
      formula: "1+1"
    },
    {
      hyperlink: "https://example.com",
      text: "正文"
    }
  ]) {
    const changed = await editWorkbook(plain, book => {
      book.getWorksheet("待办").getCell("E3").value = value;
    });

    await assert.rejects(decodeExcel(changed), /待办第 3 行/);
  }

  const changed = await editWorkbook(plain, book => {
    book.getWorksheet("待办").getCell("E2").value = "编号";
  });

  await assert.rejects(decodeExcel(changed), /表头无效/);
});
test("旧待办 Excel 合并保留本机描述，正文更新和主动清空均可迁移", async () => {
  const local = snapshot({
    ...task,
    description
  });

  const legacy = snapshot({
    ...task,
    done: false
  });

  const before = planImport(local, await decodeExcel(await encodeExcel(legacy)), "旧.xlsx", false);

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

    const incoming = await decodeExcel(await encodeExcel(edited));

    const plan = planImport(local, incoming, "更新.xlsx", false);

    assert.equal(plan.preview.items[0].updated, 1);
    assert.deepEqual(plan.next.tasks, edited.tasks);
    assert.equal(planImport(plan.next, incoming, "更新.xlsx", false).preview.items[0].updated, 0);
  }

  assert.deepEqual(await decodeExcel(await encodeExcel(local)), local);
  assert.equal(local.tasks[0].description, description);
});
