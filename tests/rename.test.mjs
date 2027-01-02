/**
 * 验证批量命名、预览凭据、文件身份及撤销和回滚边界。
 */
import assert from "node:assert/strict";
import fs from "node:fs/promises";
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

import createRenamePlan from "@/modules/rename/main/createRenamePlan";
import {
  buildNames,
  checkName,
  commitNames,
  inspectNames,
  readIdentity
} from "@/modules/rename/main/files";

const rules = {
  base: "",
  prefix: "一部_",
  suffix: "_",
  find: "原",
  replacement: "$&",
  numbered: true,
  start: "9",
  digits: "3"
};

const originals = [
  "原件A.txt",
  "原件B.txt"
];

const targets = [
  "副本A.txt",
  "副本B.txt"
];

// 每个用例仅创建、修改和清理自己的临时文件。
async function prepare(context) {
  const folder = await fs.mkdtemp(join(tmpdir(), "desk-hub-rename-"));

  context.after(() => {
    return fs.rm(folder, {
      recursive: true,
      force: true
    });
  });

  return Promise.all(originals.map(async name => {
    const path = join(folder, name);

    await fs.writeFile(path, name);

    return {
      path,
      identity: await readIdentity(path)
    };
  }));
}

test("批量命名保留扩展名，替换字符串按字面量处理，序号支持前导零", () => {
  const files = [
    {
      path: "原件.txt"
    },
    {
      path: "原件.tar.gz"
    }
  ];

  assert.deepEqual(buildNames(files, rules), [
    "一部_$&件_009.txt",
    "一部_$&件.tar_010.gz"
  ]);
  assert.throws(() => {
    buildNames(files, {
      ...rules,
      start: "-1"
    });
  }, /序号/);
});

test("目标名称拒绝跨目录、设备名、异常扩展名和超长名称", () => {
  for (const name of [
    "../x.txt",
    "x\\y.txt",
    "CON.txt",
    "LPT1.txt",
    ".txt",
    "file.exe",
    `${"文".repeat(90)}.txt`
  ]) {
    assert.ok(checkName(name, "a.txt"));
  }

  assert.equal(checkName("项目 2026.txt", "a.txt"), undefined);
});

test("重命名和撤销保留原文件的内容和标识", async context => {
  const files = await prepare(context);

  const next = await commitNames(files, targets);

  assert.equal(await fs.readFile(next[0].path, "utf8"), originals[0]);
  await assert.rejects(fs.stat(files[1].path), {
    code: "ENOENT"
  });
  const undo = await commitNames(next, originals);

  assert.deepEqual(files, undo);
  assert.equal(await readIdentity(undo[1].path), files[1].identity);
  await assert.rejects(fs.stat(next[0].path), {
    code: "ENOENT"
  });
});

test("同目录大小写重名和已有目标文件均终止整个批次", async context => {
  const files = await prepare(context);

  const rows = await inspectNames(files, [
    "new.txt",
    "NEW.txt"
  ]);

  assert.ok(rows.every(row => {
    return row.issue;
  }));

  const target = join(files[1].path, "..", targets[1]);

  await fs.writeFile(target, "已有数据");
  await assert.rejects(commitNames(files, targets), /目标文件已存在/);
  assert.equal(await fs.readFile(files[0].path, "utf8"), originals[0]);
  assert.equal(await fs.readFile(target, "utf8"), "已有数据");
});

test("拒绝对选取之后被调换的文件执行重命名", async context => {
  const files = await prepare(context);

  await fs.rename(files[0].path, `${files[0].path}.old`);
  await fs.writeFile(files[0].path, "另一份文件");
  await assert.rejects(commitNames(files, targets), /原文件已变更/);
  assert.equal(await fs.readFile(files[0].path, "utf8"), "另一份文件");
});

test("批次中名称不变的文件也要复核身份，丢失时不提交其余变更", async context => {
  const files = await prepare(context);

  const plan = createRenamePlan(files);

  const names = [
    originals[0],
    targets[1]
  ];

  await fs.unlink(files[0].path);
  const result = await plan.preview({
    ...rules,
    prefix: "",
    suffix: "",
    find: "原件B",
    replacement: "副本B",
    numbered: false
  }, true);

  assert.equal(result.ticket, undefined);
  assert.match(result.rows[0].issue, /原文件已移动/u);
  await assert.rejects(commitNames(files, names), /原文件已移动/u);
  assert.equal(await fs.readFile(files[1].path, "utf8"), originals[1]);
});

test("允许撤销到本批次的隐藏原名，普通命名仍禁止新增隐藏文件", async context => {
  const files = await prepare(context);

  const hidden = ".原件A.txt";

  const path = join(files[0].path, "..", hidden);

  await fs.rename(files[0].path, path);
  files[0].path = path;
  const next = await commitNames(files, targets);

  const names = [
    hidden,
    originals[1]
  ];

  await assert.rejects(commitNames(next, names), /隐藏文件/u);
  const plan = createRenamePlan(next, names);

  const review = await plan.preview("undo", true);

  assert.ok(review.ticket);
  const change = plan.take(review.ticket);

  const restored = await commitNames(next, change.names, change.previous === undefined);

  assert.deepEqual(restored, files);
});

test("撤销允许恢复本机已有的特殊原名，普通命名及路径越界仍被拒绝", async context => {
  const files = await prepare(context);

  const original = process.platform === "win32" ? `${"文".repeat(86)}.txt` : "报告?.txt";

  const path = join(files[0].path, "..", original);

  await fs.rename(files[0].path, path);
  files[0].path = path;
  const next = await commitNames(files, targets);

  const previous = [
    original,
    originals[1]
  ];

  await assert.rejects(commitNames(next, previous), /无效字符|过长/u);
  assert.ok(checkName("../越界.txt", targets[0], true));
  assert.ok(checkName("..", "无扩展名", true));
  assert.ok(checkName("不同后缀.png", targets[0], true));
  const plan = createRenamePlan(next, previous);

  const review = await plan.preview("undo", true);

  assert.ok(review.ticket);
  const change = plan.take(review.ticket);

  const restored = await commitNames(next, change.names, true);

  assert.deepEqual(restored, files);
  assert.equal(await fs.readFile(path, "utf8"), originals[0]);
});

test("第二个文件被占用时，第一项可恢复原名并移除临时入口", async context => {
  const files = await prepare(context);

  const {
    unlink
  } = fs;

  const failure = context.mock.method(fs, "unlink", async path => {
    if (path === files[1].path) {
      throw new Error("占用");
    }

    await unlink(path);
  });

  syncBuiltinESMExports();

  try {
    await assert.rejects(commitNames(files, targets), /已回退/);
  } finally {
    failure.mock.restore();
    syncBuiltinESMExports();
  }

  assert.equal(await fs.readFile(files[0].path, "utf8"), originals[0]);
  assert.equal(await fs.readFile(files[1].path, "utf8"), originals[1]);
  const remaining = await fs.readdir(join(files[1].path, ".."));

  assert.deepEqual(new Set(remaining), new Set(originals));
});

test("普通预览、无变更和冲突均不能提交，核对后的凭据仅生效一次", async context => {
  const files = await prepare(context);

  const plan = createRenamePlan(files);

  const editing = await plan.preview(rules, false);

  const unchanged = await plan.preview({
    ...rules,
    prefix: "",
    find: "",
    suffix: "",
    numbered: false
  }, true);

  const duplicate = await plan.preview({
    ...rules,
    base: "同名",
    numbered: false
  }, true);

  assert.equal(editing.ticket, undefined);
  assert.equal(unchanged.ticket, undefined);
  assert.equal(duplicate.ticket, undefined);
  await assert.rejects(plan.preview("undo", true), /没有可撤销/u);

  const review = await plan.preview(rules, true);

  assert.ok(review.ticket);
  assert.throws(() => {
    plan.take("错误凭据");
  }, /预览已失效/u);
  assert.deepEqual(plan.take(review.ticket).names, buildNames(files, rules));
  assert.throws(() => {
    plan.take(review.ticket);
  }, /预览已失效/u);
});

test("更换规则、取消或迟到的预览结果都不能继续提交", async context => {
  const files = await prepare(context);

  const plan = createRenamePlan(files);

  const old = await plan.preview(rules, true);

  const pending = plan.preview(rules, true);

  const next = await plan.preview({
    ...rules,
    prefix: "另一批_"
  }, true);

  const stale = await pending;

  assert.equal(stale.ticket, undefined);
  assert.throws(() => {
    plan.take(old.ticket);
  }, /预览已失效/u);
  assert.ok(next.ticket);
  plan.discard();
  assert.throws(() => {
    plan.take(next.ticket);
  }, /预览已失效/u);

  const cancelled = plan.preview(rules, true);

  plan.discard();
  const discarded = await cancelled;

  assert.equal(discarded.ticket, undefined);
});

test("撤销核对展示原名，核对之后被占用的名称也不会覆盖", async context => {
  const files = await prepare(context);

  const plan = createRenamePlan(files);

  const review = await plan.preview(rules, true);

  const {
    names, previous
  } = plan.take(review.ticket);

  const next = await commitNames(files, names);

  const undo = createRenamePlan(next, previous);

  const restore = await undo.preview("undo", true);

  assert.deepEqual(restore.rows.map(row => {
    return row.next;
  }), originals);
  assert.ok(restore.ticket);
  await fs.writeFile(files[0].path, "另一个文件");
  await assert.rejects(commitNames(next, undo.take(restore.ticket).names), /目标文件已存在/u);
  assert.equal(await fs.readFile(files[0].path, "utf8"), "另一个文件");
  const conflict = await undo.preview("undo", true);

  assert.equal(conflict.ticket, undefined);
});
