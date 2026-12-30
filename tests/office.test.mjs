/** 检查日常办公工具注册、存档兼容性和桌面控件布局。 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  validNotes,
  tones
} from "@/modules/notes/utils";
import {
  formatDeadline,
  parseTasks,
  quickDeadline,
  sortTasks
} from "@/modules/tasks/utils";
import {
  filterTools,
  toolGroups,
  toolIds,
  toolNames
} from "@/shared/contracts/tools";
import {
  parseSettings
} from "@/settings/schema";
import controlBounds from "@/modules/scroll/main/controlBounds";

test("工具只属于一个分组，设置升级时保留旧开关并启用新增入口", () => {
  assert.equal(toolGroups.length, 6);
  assert.equal(toolIds.length, 29);
  assert.equal(toolGroups[2].label, "文档处理");
  assert.deepEqual(toolGroups[2].ids.slice(0, 5), [
    "word-pdf",
    "word-images",
    "ppt-images",
    "pdf-images",
    "images-pdf"
  ]);
  assert.equal(toolNames.pets, "桌面宠物");
  assert.deepEqual(toolIds, Object.keys(toolNames));
  const {
    enabled
  } = parseSettings({
    enabled: {
      ocr: false,
      "id-photo": false
    }
  }, false);

  for (const id of toolIds) {
    assert.equal(enabled[id], ![
      "id-photo",
      "ocr",
      "scroll"
    ].includes(id));
  }
});

test("按名称或格式搜索 PDF 转图片时区分转换方向，停用后不再显示", () => {
  for (const query of [
    "PDF 转图片",
    "pdf 转 JPG",
    "PDF 转长图",
    "PDF to PNG",
    "PDF to Images"
  ]) {
    assert.deepEqual(filterTools(query)[0].ids, [
      "pdf-images"
    ]);
    assert.deepEqual(filterTools(query, [
      "images-pdf"
    ]), []);
  }
});

test("保留空便签，拒绝重复编号、越界色号和无效存档", () => {
  const item = {
    id: "A",
    text: "",
    pinned: true,
    modified: 123,
    tone: 0
  };

  assert.equal(validNotes([
    item
  ]), true);
  assert.equal(validNotes([
    item,
    item
  ]), false);
  assert.equal(validNotes([
    {
      ...item,
      tone: tones.length
    }
  ]), false);
  assert.equal(validNotes([
    {
      ...item,
      pinned: "true"
    }
  ]), false);
});

test("待办先显示临期项目，未设时间的排在其后，完成的置底", () => {
  const make = (id, due = "", done = false) => {
    return {
      id,
      title: "整理文件",
      due,
      done
    };
  };

  const entries = [
    make("old", "2025-05-10T12:00", true),
    make("any"),
    make("late", "2026-07-08T10:00"),
    make("early", "2026-07-08T09:00")
  ];

  const sorted = sortTasks(parseTasks(entries));

  assert.deepEqual(
      sorted.map(item => {
        return item.id;
      }),
      [
        "early",
        "late",
        "any",
        "old"
      ]
  );
  assert.equal(entries[0].id, "old");
  assert.deepEqual(parseTasks(null), []);
  assert.throws(() => {
    parseTasks([
      make("A"),
      make("A")
    ]);
  });
  assert.throws(() => {
    parseTasks([
      make("B", "不合法")
    ]);
  });
});

test("待办截止时间按本地自然日显示相对日期，跨年时补充年份", () => {
  const now = Date.parse("2026-12-31T23:50");

  assert.equal(formatDeadline("", now), "");
  assert.equal(formatDeadline("2026-12-30T09:00", now), "昨天 09:00");
  assert.equal(formatDeadline("2026-12-31T09:00", now), "今天 09:00");
  assert.equal(formatDeadline("2027-01-01T00:05", now), "明天 00:05");
  assert.equal(formatDeadline("2026-12-25T17:30", now), "12月25日 17:30");
  assert.equal(formatDeadline("2027-01-02T09:00", now), "2027年1月2日 09:00");
});

test("快捷截止时间跨年后仍使用本地日期和分钟", () => {
  const now = Date.parse("2026-12-31T23:50:30");

  assert.equal(quickDeadline("15 分钟后", now), "2027-01-01T00:05");
  assert.equal(quickDeadline("1 小时后", now), "2027-01-01T00:50");
  assert.equal(quickDeadline("明天 09:00", now), "2027-01-01T09:00");
});

test("副屏逻辑坐标与原图物理像素换算正确，控制条避开小选区", () => {
  const display = {
    bounds: {
      x: -1000,
      y: 0
    },
    workArea: {
      x: -1000,
      y: 24,
      width: 1000,
      height: 760
    },
    scaleFactor: 2
  };

  const box = {
    x: 400,
    y: 0,
    width: 1200,
    height: 360
  };

  const small = controlBounds(display, box);

  assert.equal(small.skip, 0);
  assert.ok(small.position.y >= 180);
  assert.ok(small.position.x < 0);
  const tall = controlBounds(display, {
    ...box,
    height: 1560
  });

  assert.ok(tall.skip > 0 && tall.skip < 200);
  assert.equal(controlBounds(display, {
    ...box,
    height: 1560,
    x: 0,
    width: 100
  }).skip, 0);
});
