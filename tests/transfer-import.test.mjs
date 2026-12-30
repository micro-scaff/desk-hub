import assert from "node:assert/strict";
import fs from "node:fs";
import {
  syncBuiltinESMExports
} from "node:module";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import planImport from "@/app/main/transfer/planImport";
import replaceFiles from "@/app/main/transfer/replaceFiles";
import verifySelection from "@/app/main/transfer/verifySelection";
import {
  parseHome
} from "@/modules/pets/domain";
import {
  defaultSettings
} from "@/settings/schema";

function task(id, done = false) {
  return {
    id,
    title: id,
    due: "",
    done
  };
}

const note = {
  id: "n",
  text: "便签",
  pinned: false,
  modified: 123,
  tone: 1
};

const base = {
  settings: defaultSettings(false),
  calendar: [],
  tasks: [
    task("本机"),
    task("相同"),
    task("冲突")
  ],
  notes: [
    note
  ],
  pets: parseHome(null, 123)
};

const file = {
  settings: defaultSettings(true),
  calendar: [
    {
      id: "c",
      title: "日程",
      date: "2026-12-17",
      time: ""
    }
  ],
  tasks: [
    task("新增"),
    task("冲突", true),
    task("相同")
  ],
  notes: [
    {
      ...note,
      text: "来自另一台电脑"
    }
  ],
  pets: null
};

const plan = planImport(base, file, "DeskHub.xlsx", false);

test("换机预览区分新增、更新和相同记录，合并保留本机独有条目，再次导入没有变更", () => {
  const {
    preview, next
  } = plan;

  assert.deepEqual(preview.items[0], {
    key: "tasks",
    total: 3,
    added: 1,
    updated: 1
  });
  assert.deepEqual(next.tasks, [
    task("新增"),
    task("本机"),
    task("相同"),
    task("冲突", true)
  ]);
  assert.deepEqual(next.notes, file.notes);
  assert.deepEqual(next.pets, base.pets);
  assert.deepEqual(next.calendar, file.calendar);
  assert.equal(preview.shortcutKept, true);
  assert.equal(next.settings.shortcut, base.settings.shortcut);
  assert.equal(base.tasks[2].done, false);

  const repeat = planImport(next, file, "再次导入.xlsx", false);

  for (const row of repeat.preview.items) {
    assert.equal(row.added + row.updated, 0);
  }

  const mac = planImport(base, file, "mac.xlsx", true);

  assert.equal(mac.preview.shortcutKept, false);
  assert.equal(mac.next.settings.shortcut, file.settings.shortcut);
});

test("不能写入任意类别、重复项、空项或预览后在本机发生变化的类别", () => {
  const current = {
    ...base,
    notes: []
  };

  function check(keys) {
    verifySelection(plan, keys, current, () => {
      return false;
    });
  }

  check([
    "tasks",
    "calendar"
  ]);

  for (const keys of [
    [],
    [
      "notes"
    ],
    [
      "pets"
    ],
    [
      "tasks",
      "tasks"
    ],
    [
      "../settings"
    ],
    [
      "constructor"
    ]
  ]) {
    assert.throws(() => {
      check(keys);
    });
  }

  assert.throws(() => {
    verifySelection(plan, [
      "notes"
    ], base, id => {
      return id === note.id;
    });
  }, /正在桌面打开/);
});

test("写入中断会恢复已替换的文件和上次备份，移除本轮新建的文件", context => {
  const folder = fs.mkdtempSync(join(tmpdir(), "desk-hub-import-"));

  const previous = join(folder, "before-import.xlsx");

  const added = join(folder, "tasks.json");

  const failed = join(folder, "notes.json");

  const move = fs.renameSync;

  try {
    fs.writeFileSync(previous, "上一次备份");
    fs.writeFileSync(failed, "原便签");
    context.mock.method(fs, "renameSync", (source, target) => {
      if (target === failed) {
        throw new Error("模拟目标文件被锁定");
      }

      move(source, target);
    });
    syncBuiltinESMExports();
    assert.throws(() => {
      replaceFiles([
        previous,
        added,
        failed
      ].map(path => {
        return {
          path,
          content: "替换内容"
        };
      }));
    }, /原有数据已保留/);
    assert.equal(fs.readFileSync(previous, "utf8"), "上一次备份");
    assert.equal(fs.readFileSync(failed, "utf8"), "原便签");
    assert.equal(fs.existsSync(added), false);
    assert.equal(fs.readdirSync(folder).length, 2);
  } finally {
    context.mock.restoreAll();
    syncBuiltinESMExports();
    fs.rmSync(folder, {
      recursive: true,
      force: true
    });
  }
});

test("导入预览只列出本次应用设置时会被停用的工具", () => {
  const settings = defaultSettings(false);

  settings.enabled.calendar = false;
  const result = planImport(base, {
    ...file,
    settings
  }, "settings.xlsx", false);

  assert.deepEqual(result.preview.disabledTools, [
    "calendar"
  ]);
});
