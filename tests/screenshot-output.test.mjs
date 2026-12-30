import sharp from "sharp";

import assert from "node:assert/strict";
import fs from "node:fs";
import {
  syncBuiltinESMExports
} from "node:module";
import {
  mkdir,
  mkdtemp,
  rm,
  writeFile,
  readdir,
  readFile,
  rename,
  truncate,
  symlink
} from "node:fs/promises";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import History from "@/modules/screenshot/main/output/History";
import saveUnique from "@/modules/screenshot/main/output/saveUnique";
import cleanupLegacyOutbox from "@/modules/screenshot/main/output/cleanupLegacyOutbox";
import config from "@/modules/screenshot/main/output/config";
import pngSize from "@/modules/screenshot/main/output/pngSize";

const png = await sharp({
  create: {
    width: 16,
    height: 27,
    channels: 4,
    background: "#ff003300"
  }
}).
    png().
    toBuffer();

async function temp(t) {
  const path = await mkdtemp(join(tmpdir(), "desk-output-"));

  t.after(() => {
    return rm(path, {
      recursive: true,
      force: true
    });
  });

  return path;
}

test("只持久化主动开启的成图，副本在重启后清除，历史无法读取或删除其他文件", async t => {
  const dir = await temp(t);

  await writeFile(join(dir, "other.png"), png);
  const a = new History(dir);

  await a.open(7);
  await a.add(png, false, 7);
  await a.add(png, true, 7);
  await a.add(png, true, 7, "[]");
  const [
    draft,
    disk,
    session
  ] = a.list();

  assert.equal(session.saved, false);
  assert.equal(draft.editable, true);
  const stored = await a.read(draft.id);

  assert.equal(stored.draft, "[]");
  assert.deepEqual(await a.read(disk.id), {
    png,
    draft: undefined
  });
  const files2 = await readdir(dir);

  assert.equal(files2.length, 2);
  const b = new History(dir);

  await b.open(7);
  assert.deepEqual(b.list(), [
    disk
  ]);
  await assert.rejects(b.read("../other.png"));
  await b.remove("other.png");
  await b.remove("all");
  assert.deepEqual(await readdir(dir), [
    "other.png"
  ]);
});

test("历史容量和有效期会同时约束磁盘文件", async t => {
  const dir = await temp(t);

  const history = new History(dir);

  for (let i = 0; i < 26; i++) {
    // eslint-disable-next-line no-await-in-loop -- 按实际截图的先后顺序提交。
    await history.add(png, true, 1);
  }

  const items = history.list();

  assert.equal(items.length, 24);
  const files24 = await readdir(dir);

  assert.equal(files24.length, 24);
  const [
    {
      id
    }
  ] = items;

  const expired = String(Date.now() - 86_401_000) + id.slice(13);

  await rename(join(dir, id), join(dir, expired));
  const reopened = new History(dir);

  await reopened.open(1);
  assert.equal(reopened.list().length, 23);
  const files23 = await readdir(dir);

  assert.equal(files23.length, 23);
});

test("历史目录被替换成符号链接时禁止跨目录读、写和清理", {
  skip: process.platform === "win32"
}, async t => {
  const root = await temp(t);

  const dir = join(root, "history");

  const moved = join(root, "moved");

  const history = new History(dir);

  await history.add(png, true, 7);
  const [
    item
  ] = history.list();

  await rename(dir, moved);
  await symlink(moved, dir, "dir");
  await assert.rejects(history.read(item.id));
  await assert.rejects(history.add(png, true, 7));
  await assert.rejects(history.remove("all"));
  assert.deepEqual(await readFile(join(moved, item.id)), png);
});

test("历史写入中断时原有历史仍可恢复，临时文件不残留", async t => {
  const dir = await temp(t);

  const history = new History(dir);

  await history.add(png, true, 7);
  const before = await readdir(dir);

  const snapshot = history.list();

  t.mock.method(fs.promises, "rename", async () => {
    throw new Error("模拟重命名错误");
  });
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });
  await assert.rejects(history.add(png, true, 7), /重命名/u);
  assert.deepEqual(history.list(), snapshot);
  assert.deepEqual(await readdir(dir), before);
  await history.open(7);
  assert.deepEqual(new Set(history.list()), new Set(snapshot));
});

test("内存、历史文件和副本共用容量上限，移除历史不访问外部引用", async t => {
  const dir = await temp(t);

  const external = await saveUnique(dir, png);

  const index = join(dir, "references.json");

  await writeFile(index, JSON.stringify([
    {
      path: external
    }
  ]));
  const history = new History(dir);

  await history.add(png, true, 7);
  const [
    item
  ] = history.list();

  await truncate(join(dir, item.id), 100 * 1024 * 1024);
  await history.open(7);
  await history.add(png, false, 7);
  await history.add(png, true, 7, "a".repeat(16 * 1024 * 1024));
  const records = history.list();

  assert.equal(records.length, 2);
  assert.ok(records.every(entry => {
    return !entry.saved;
  }));
  await assert.rejects(readFile(join(dir, item.id)), /ENOENT/u);
  await history.remove("all");
  assert.deepEqual(await readFile(external), png);
  assert.deepEqual(JSON.parse(await readFile(index, "utf8")), [
    {
      path: external
    }
  ]);
});

test("本地时间命名，同秒并发保存跨年顺延，已保存的文件不被替换", async t => {
  const dir = await temp(t);

  const date = new Date(2026, 11, 31, 23, 59, 59, 965);

  const first = await saveUnique(dir, png, date);

  assert.equal(first, join(dir, "20261231235959.png"));
  const next = await Promise.all([
    saveUnique(dir, Buffer.from("second"), date),
    saveUnique(dir, Buffer.from("third"), date)
  ]);

  assert.deepEqual(new Set(next), new Set([
    join(dir, "20270101000000.png"),
    join(dir, "20270101000001.png")
  ]));
  assert.deepEqual(await readFile(first), png);
  await assert.rejects(saveUnique(join(dir, "missing"), png));
});

const legacyName = "DeskHub-88ba2d8a-b66b-4d02-b6b0-78a20426bc45.png";

test("升级时只清理旧版临时目录中符合专属命名的 PNG", async t => {
  const dir = await temp(t);

  const outbox = join(dir, "outbox");

  cleanupLegacyOutbox(dir);
  await mkdir(outbox);
  await writeFile(join(outbox, legacyName), png);
  await writeFile(join(outbox, "DeskHub-notes.png"), png);
  cleanupLegacyOutbox(dir);
  assert.deepEqual(await readdir(outbox), [
    "DeskHub-notes.png"
  ]);
});

test("清理旧版临时图片跳过符号链接，不跟随重定向的目录", {
  skip: process.platform === "win32"
}, async t => {
  const dir = await temp(t);

  const outbox = join(dir, "outbox");

  const other = join(dir, "other");

  await mkdir(other);
  const file = join(other, legacyName);

  await writeFile(file, png);
  await symlink(other, outbox, "dir");
  cleanupLegacyOutbox(dir);
  assert.deepEqual(await readFile(file), png);

  await rm(outbox);
  await mkdir(outbox);
  const link = join(outbox, legacyName);

  await symlink(file, link);
  cleanupLegacyOutbox(dir);
  assert.deepEqual(await readFile(link), png);
});

test("截图设置写入失败时不更新内存或旧配置，重试不覆盖同名临时文件", async t => {
  const dir = await temp(t);

  const pending = join(dir, "output.json.tmp");

  await writeFile(pending, "保留原文");
  config.open(dir);
  config.update({
    days: 14
  });
  const failure = t.mock.method(fs, "renameSync", () => {
    throw new Error("模拟替换失败");
  });

  syncBuiltinESMExports();

  try {
    assert.throws(() => {
      config.update({
        days: 30
      });
    }, /模拟替换失败/);
  } finally {
    failure.mock.restore();
    syncBuiltinESMExports();
  }

  assert.equal(config.get().days, 14);
  config.open(dir);
  assert.equal(config.get().days, 14);
  config.update({
    days: 30
  });
  assert.equal(config.get().days, 30);
  assert.equal(await readFile(pending, "utf8"), "保留原文");
  const files = await readdir(dir);

  assert.equal(files.length, 2);
});

test("从按需缓存版本恢复时默认仅本次运行，保留选窗、保存目录及自动保存规则", async t => {
  const dir = await temp(t);

  const current = {
    directory: dir,
    automatic: [
      "capture"
    ],
    listary: true,
    hideMainWindow: true,
    keepDesktopPets: true,
    detectWindows: false
  };

  await writeFile(join(dir, "output.json"), JSON.stringify(current));
  config.open(dir);
  assert.deepEqual(config.get(), {
    ...current,
    disk: false,
    days: 7
  });
  config.update({
    disk: true,
    days: 90
  });
  config.open(dir);
  assert.deepEqual(config.get(), {
    ...current,
    disk: true,
    days: 90
  });
  assert.throws(() => {
    config.update({
      disk: "false"
    });
  });
  assert.throws(() => {
    config.update({
      detectWindows: 0
    });
  });
});

test("使用默认目录可以启用自动保存，设置更新仍不允许通过参数替换本机目录", async t => {
  const dir = await temp(t);

  config.open(dir);
  config.update({
    directory: "/elsewhere",
    automatic: [
      "copy"
    ]
  });
  assert.equal(config.get().directory, "");
  assert.deepEqual(config.get().automatic, [
    "copy"
  ]);
  assert.throws(() => {
    config.update({
      days: 0
    });
  });
  config.selectDirectory(dir);
  config.update({
    directory: "/elsewhere",
    automatic: [
      "copy"
    ]
  });
  config.open(dir);
  assert.equal(config.get().directory, dir);
  assert.deepEqual(config.get().automatic, [
    "copy"
  ]);
});

test("截图默认保留主窗口，开关独立持久化且只接受布尔值", async t => {
  const dir = await temp(t);

  config.open(dir);
  assert.equal(config.get().hideMainWindow, false);
  config.update({
    hideMainWindow: true
  });
  config.selectDirectory(dir);
  config.update({
    days: 30
  });
  assert.throws(() => {
    config.update({
      hideMainWindow: "false"
    });
  });
  config.open(dir);
  assert.equal(config.get().hideMainWindow, true);
  config.update({
    hideMainWindow: false
  });
  config.open(dir);
  assert.equal(config.get().hideMainWindow, false);
  assert.equal(config.get().directory, dir);
  assert.equal(config.get().days, 30);
});

test("截图默认不保留桌面宠物，两个窗口开关独立持久化且拒绝非法值", async t => {
  const dir = await temp(t);

  config.open(dir);
  assert.equal(config.get().keepDesktopPets, false);
  config.update({
    hideMainWindow: true
  });
  assert.equal(config.get().keepDesktopPets, false);
  config.update({
    keepDesktopPets: true
  });
  config.open(dir);
  assert.equal(config.get().hideMainWindow, true);
  assert.equal(config.get().keepDesktopPets, true);
  config.update({
    hideMainWindow: false
  });
  assert.throws(() => {
    config.update({
      keepDesktopPets: "false"
    });
  }, /设置/);
  config.open(dir);
  assert.equal(config.get().keepDesktopPets, true);
  assert.equal(config.get().hideMainWindow, false);
  config.update({
    keepDesktopPets: false
  });
  config.open(dir);
  assert.equal(config.get().keepDesktopPets, false);
});

test("桌面宠物截图选项损坏时只恢复该选项的默认值", async t => {
  const dir = await temp(t);

  const settings = {
    directory: dir,
    automatic: [
      "capture"
    ],
    disk: true,
    days: 30,
    listary: true,
    hideMainWindow: true
  };

  await writeFile(join(dir, "output.json"), JSON.stringify({
    ...settings,
    detectWindows: "false",
    keepDesktopPets: "true"
  }));
  config.open(dir);
  assert.deepEqual(config.get(), {
    ...settings,
    detectWindows: true,
    keepDesktopPets: false
  });
});

const legacyFields = {
  有效: {
    application: "example.exe",
    args: [
      "--open"
    ]
  },
  损坏: {
    application: 42,
    args: [
      "\0"
    ]
  }
};

for (const [
  name,
  legacy
] of Object.entries(legacyFields)) {
  test(`旧版应用字段${name}时仍保留其他截图设置，重新保存后移除废弃字段`, async t => {
    const dir = await temp(t);

    const file = join(dir, "output.json");

    const settings = {
      directory: dir,
      automatic: [
        "copy",
        "pin",
        "extract"
      ],
      disk: true,
      days: 15,
      listary: true
    };

    await writeFile(file, JSON.stringify({
      ...settings,
      ...legacy
    }));
    config.open(dir);
    assert.deepEqual(config.get(), {
      ...settings,
      detectWindows: true,
      hideMainWindow: false,
      keepDesktopPets: false
    });
    config.update({
      days: 30
    });
    assert.deepEqual(JSON.parse(await readFile(file, "utf8")), {
      ...settings,
      detectWindows: true,
      hideMainWindow: false,
      keepDesktopPets: false,
      days: 30
    });
  });
}

test("图片跨进程读取按子数组的偏移校验尺寸并拒绝无效、超大的图片", () => {
  const invalid = Buffer.from(png);

  invalid.writeUInt32BE(40_000, 16);
  assert.throws(() => {
    pngSize(invalid);
  });
  assert.throws(() => {
    pngSize(Buffer.alloc(80));
  });
  assert.deepEqual(pngSize(Buffer.concat([
    invalid,
    png
  ]).subarray(invalid.length)), {
    width: 16,
    height: 27
  });
});

test("截图完成规则可以和其他三项一起持久化，重复或未知规则不会覆盖原配置", async t => {
  const dir = await temp(t);

  const automatic = [
    "capture",
    "copy",
    "pin",
    "extract"
  ];

  config.open(dir);
  config.update({
    automatic
  });
  config.open(dir);
  assert.deepEqual(config.get().automatic, automatic);
  assert.throws(() => {
    config.update({
      automatic: [
        "capture",
        "capture"
      ]
    });
  }, /设置/);
  assert.throws(() => {
    config.update({
      automatic: [
        "unknown"
      ]
    });
  }, /设置/);
  assert.deepEqual(config.get().automatic, automatic);
});

test("磁盘中途写入失败不会留下半张 PNG，也不会删除重名的原文件", async t => {
  const dir = await temp(t);

  const date = new Date(2026, 11, 28, 12, 34, 56);

  const original = join(dir, "20261228123456.png");

  await writeFile(original, png);
  const {
    open
  } = fs.promises;

  t.mock.method(fs.promises, "open", async (...args) => {
    const handle = await open(...args);

    const write = handle.writeFile.bind(handle);

    t.mock.method(handle, "writeFile", async bytes => {
      await write(bytes.subarray(0, 3));

      throw new Error("模拟磁盘空间不足");
    });

    return handle;
  });
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll(); syncBuiltinESMExports();
  });
  await assert.rejects(saveUnique(dir, png, date), /磁盘空间不足/);
  assert.deepEqual(await readdir(dir), [
    "20261228123456.png"
  ]);
  assert.deepEqual(await readFile(original), png);
});
