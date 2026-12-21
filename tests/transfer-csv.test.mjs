/** 桌面迁移 CSV 使用真实的设置和工具存档校验，不调用 Electron 或磁盘。 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  decodeCsv,
  encodeCsv
} from "@/app/main/transfer/csv";
import {
  parseHome
} from "@/modules/pets/domain";
import {
  defaultSettings
} from "@/settings/schema";

const empty = {
  settings: defaultSettings(true),
  calendar: [],
  notes: [],
  tasks: [],
  pets: null
};

const base = encodeCsv(empty);

const [
  header,
  settings
] = base.split("\r\n");

test("CSV 导出带 BOM、中文表头和 CRLF，只有设置时不新建宠物", () => {
  assert.equal(header, "\u{FEFF}DeskHub版本,类型,编号,内容,日期,时间,截止时间,已完成,颜色,置顶,修改时间,其他数据");
  assert.ok(settings.startsWith("1,设置,"));
  assert.equal(base, `${header}\r\n${settings}\r\n`);
  assert.deepEqual(decodeCsv(base), empty);
  assert.deepEqual(decodeCsv(base.slice(1, -2).replaceAll("\r\n", "\n")), empty);
});

test("所有记录往返保留顺序、全天日程、空便签与字段中的空白、引号、逗号及换行", () => {
  const data = {
    settings: defaultSettings(false),
    calendar: [
      {
        id: "001",
        date: "2028-02-29",
        title: "  核对“材料”  ",
        time: ""
      },
      {
        id: "002",
        date: "2028-03-01",
        title: "开会, \"讨论\"",
        time: "09:00"
      }
    ],
    notes: [
      {
        id: "001",
        text: "",
        tone: 0,
        pinned: false,
        modified: 0
      },
      {
        id: "id,\"2\"",
        text: "\r\n第一行\n第二行\r\"末尾\"\t ",
        tone: 1,
        pinned: true,
        modified: 1_787_777_000_321
      }
    ],
    tasks: [
      {
        id: "任务一",
        title: "未设置截止时间",
        due: "",
        done: true
      },
      {
        id: "任务二",
        title: "  记下新想法 🪴  ",
        due: "2026-12-31T23:59",
        done: false
      }
    ],
    pets: parseHome(null, 123_456)
  };

  const csv = encodeCsv(data);

  assert.ok(csv.includes("\"开会, \"\"讨论\"\"\""));
  assert.deepEqual(decodeCsv(csv), data);
});

test("自由文本与编号均防止表格执行公式，原有单引号也能还原", () => {
  for (const value of [
    "=1+1",
    "+2",
    "-3",
    "@SUM(A1)",
    "\t=1",
    "\n=2",
    "  @x",
    "'普通文字",
    "'=1",
    "''",
    "＝1"
  ]) {
    const data = {
      ...empty,
      tasks: [
        {
          id: value,
          title: value,
          due: "",
          done: false
        }
      ]
    };

    const csv = encodeCsv(data);

    assert.ok(csv.includes(`1,待办,"'${value}","'${value}",`));
    assert.deepEqual(decodeCsv(csv), data);
  }
});

test("拒绝表头、版本、记录类型、列数与双引号结构错误的 CSV", () => {
  for (const value of [
    "",
    header,
    settings,
    base.replace("内容", "名称"),
    base.replace("1,设置", "2,设置"),
    base.replace("设置", "未知"),
    `${base}1,待办`,
    `${base}1,待办,a,b,,,,否,,,,,`,
    `${base}1,待办,x,"未闭合,,,,否,,,,`,
    `${base}1,待办,x,a"b,,,,否,,,,`,
    `${base}1,待办,x,"a"b,,,,否,,,,`,
    `${base}1,待办,x,a,,,,否,,,,\r`
  ]) {
    assert.throws(() => {
      decodeCsv(value);
    }, /CSV/);
  }
});

test("设置必须唯一，宠物可省略但拒绝重复或空值，其他数据只能是对象", () => {
  const pets = encodeCsv({
    ...empty,
    pets: parseHome(null, 123)
  }).slice(base.length, -2);

  for (const value of [
    `${header}\r\n${pets}`,
    base + settings,
    `${base}${pets}\r\n${pets}`,
    `${base}1,宠物,,,,,,,,,,null`,
    `${base}1,宠物,,,,,,,,,,[]`,
    `${base}1,宠物,,,,,,,,,,`,
    `${header}\n1,设置,,,,,,,,,,invalid`,
    `${header}\n1,设置,,,,,,,,,,{}`
  ]) {
    assert.throws(() => {
      decodeCsv(value);
    });
  }
});

test("拒绝非法布尔值、缺损数字、列错位和不符合原工具存档要求的内容", () => {
  const task = "1,待办,1,记录,,,,否,,,,";

  const note = "1,便签,1,正文,,,,,1,是,0,";

  assert.equal(decodeCsv(base + task).tasks[0].done, false);
  assert.equal(decodeCsv(base + note).notes[0].modified, 0);

  for (const row of [
    task.replace("否", "false"),
    task.replace("否", ""),
    `${task}多余字段`,
    task.replace("记录", " "),
    `${task}\n${task}`,
    note.replace("是", "1"),
    note.replace(",1,是", ",,是"),
    note.replace("是,0", "是,NaN"),
    note.replace("是,0", "是,"),
    note.replace(",1,是", ",9999,是"),
    "1,日程,2,会议,2026-02-30,09:00,,,,,,"
  ]) {
    assert.throws(() => {
      decodeCsv(base + row);
    });
  }
});
