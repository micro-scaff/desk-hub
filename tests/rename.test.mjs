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
