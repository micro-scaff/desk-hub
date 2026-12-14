/** 检查日常办公工具注册、存档兼容性和桌面控件布局。 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  validNotes,
  tones
} from "@/modules/notes/utils";
import {
  parseTasks,
  sortTasks
} from "@/modules/tasks/utils";
import {
  toolGroups,
  toolIds,
  toolNames
} from "@/shared/contracts/tools";
import {
  parseSettings
} from "@/settings/schema";
import controlBounds from "@/modules/screenshot/main/scroll/controlBounds";

test("工具只属于一个分组，设置升级时保留旧开关并启用新增入口", () => {
  assert.equal(toolGroups.length, 5);
  assert.equal(toolIds.length, 25);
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
      "ocr"
    ].includes(id));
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
