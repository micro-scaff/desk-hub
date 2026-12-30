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

test("截图只在未保存时缓存，已保存图片以引用恢复，可编辑副本不落盘", async t => {
  const dir = await temp(t);

  // 即使选择将自动保存的截图放入历史目录，清理缓存也不能误删它。
  const path = await saveUnique(dir, png);

  const history = new History(dir);

  await history.open();
  await history.add(png);
  await history.add(png, path);
  await history.add(png, undefined, "[]");
  const [
    draft,
    file,
    cached
  ] = history.list();

  assert.equal(file.saved, true);
  assert.equal(file.cached, false);
  assert.equal(cached.saved, false);
  assert.equal(cached.cached, true);
  assert.equal(draft.editable, true);
  assert.equal(draft.cached, false);
  assert.equal(history.file(file.id), path);
  assert.equal(history.file(cached.id), undefined);
  assert.equal(history.file(draft.id), undefined);
  assert.equal(Object.hasOwn(file, "path"), false);
  assert.deepEqual(await history.read(draft.id), {
    png,
    draft: "[]"
  });
  assert.deepEqual(history.stats(), {
    count: 1,
    bytes: png.length
  });
  const files = await readdir(dir);

  assert.equal(files.filter(name => {
    return name.endsWith(".png");
  }).length, 2);
  const reopened = new History(dir);

  await reopened.open();
  assert.equal(reopened.list().length, 2);
  assert.ok(reopened.list().some(item => {
    return item.id === file.id;
  }));
  assert.deepEqual(await reopened.read(cached.id), {
    png,
    draft: undefined
  });
  assert.deepEqual(await reopened.read(file.id), {
    png,
    draft: undefined
  });
  await assert.rejects(reopened.read(draft.id));
  await assert.rejects(reopened.read("../other.png"));
  await reopened.remove("cache");
  assert.deepEqual(reopened.list(), [
    file
  ]);
  assert.deepEqual(reopened.stats(), {
    count: 0,
    bytes: 0
  });
  await assert.rejects(readFile(join(dir, cached.id)), /ENOENT/u);
  await reopened.remove("all");
  await reopened.open();
  assert.deepEqual(reopened.list(), []);
  assert.deepEqual(await readFile(path), png);
});

test("磁盘缓存、可编辑副本和已保存文件独立计数，旧版缓存不按天数清理", async t => {
  const dir = await temp(t);

  const history = new History(dir);

  const path = await saveUnique(dir, png);

  await history.add(png, path);

  for (let i = 0; i < 26; i++) {
    // eslint-disable-next-line no-await-in-loop -- 按实际截图的先后顺序提交。
    await history.add(png);
    // eslint-disable-next-line no-await-in-loop -- 交替提交图片和可编辑副本。
    await history.add(png, undefined, "[]");
  }

  assert.equal(history.list().length, 49);
  assert.equal(history.stats().count, 24);
  const {
    id
  } = history.list().find(item => {
    return item.cached;
  });

  const legacy = `1580000000000${ id.slice(13)}`;

  await rename(join(dir, id), join(dir, legacy));
  const reopened = new History(dir);

  await reopened.open();
  assert.equal(reopened.list().length, 25);
  assert.deepEqual(await reopened.read(legacy), {
    png,
    draft: undefined
  });
  await reopened.add(png);
  await assert.rejects(readFile(join(dir, legacy)), /ENOENT/u);
  assert.equal(reopened.stats().count, 24);
  assert.deepEqual(await readFile(path), png);
});

test("缓存超过 128 MiB 时从最旧项开始清理，不跳过中间的大图", async t => {
  const dir = await temp(t);

  const create = async (time, size) => {
    const path = join(dir, `${time }-88ba2d8a-b66b-4d02-b6b0-78a20426bc45-16x27.png`);

    await writeFile(path, png);
    await truncate(path, size);

    return path;
  };

  const large = 65 * 1024 * 1024;

  const oldest = await create("1580000000000", png.length);

  const second = await create("1590000000000", large);

  const latest = await create("1600000000000", large);

  const history = new History(dir);

  await history.open();
  assert.deepEqual(history.stats(), {
    count: 1,
    bytes: large
  });
  await assert.rejects(readFile(oldest), /ENOENT/u);
  await assert.rejects(readFile(second), /ENOENT/u);
  assert.ok(latest.endsWith(history.list()[0].id));
});

test("重复保存至同一路径仅保留最新引用，文件被替换或移动不读取错误图片", async t => {
  const dir = await temp(t);

  const history = new History(dir);

  const path = await saveUnique(dir, png);

  await assert.rejects(history.add(png, "../file.png"));
  await history.add(png, path);
  await history.add(png, path);
  assert.equal(history.list().length, 1);
  const [
    item
  ] = history.list();

  const other = Buffer.from(png);

  other[other.length - 1] ^= 1;
  await writeFile(path, other);
  await assert.rejects(history.read(item.id), /被修改/u);
  const moved = join(dir, "moved.png");

  await rename(path, moved);
  await assert.rejects(history.read(item.id), /已移动/u);
  await history.remove(item.id);
  await history.open();
  assert.deepEqual(history.list(), []);
  assert.deepEqual(await readFile(moved), other);
});

test("缓存目录被替换成符号链接时禁止跨目录读、写和清理", {
  skip: process.platform === "win32"
}, async t => {
  const root = await temp(t);

  const dir = join(root, "history");

  const moved = join(root, "moved");

  const history = new History(dir);

  await history.add(png);
  const [
    item
  ] = history.list();

  await rename(dir, moved);
  await symlink(moved, dir, "dir");
  await assert.rejects(history.read(item.id));
  await assert.rejects(history.add(png));
  await assert.rejects(history.remove("all"));
  assert.deepEqual(await readFile(join(moved, item.id)), png);
});

test("外部记录限额仅影响引用，清空历史和超额清理都保留已保存的图片", async t => {
  const dir = await temp(t);

  const history = new History(dir);

  await history.add(png);
  const paths = [];

  for (let i = 0; i <= 100; i++) {
    const path = join(dir, `截图-${i}.png`);

    paths.push(path);
    // eslint-disable-next-line no-await-in-loop -- 先生成实际文件，再登记其引用。
    await writeFile(path, png);
    // eslint-disable-next-line no-await-in-loop -- 历史操作按截图时间串行执行。
    await history.add(png, path);
  }

  await history.open();
  assert.equal(history.stats().count, 1);
  assert.equal(history.list().length, 101);
  assert.ok(history.list().every(item => {
    return history.file(item.id) !== paths[0];
  }));
  await history.remove("all");
  assert.deepEqual(await readFile(paths[0]), png);
  assert.deepEqual(await readFile(paths.at(-1)), png);
});

test("历史写入中断时原有索引与缓存仍可恢复，临时文件不残留", async t => {
  const dir = await temp(t);

  const history = new History(dir);

  const path = await saveUnique(dir, png);

  await history.add(png, path);
  await history.add(png);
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
  await assert.rejects(history.add(png), /重命名/u);
  await assert.rejects(history.add(png, path), /重命名/u);
  assert.deepEqual(history.list(), snapshot);
  assert.deepEqual(await readdir(dir), before);
  await history.open();
  assert.deepEqual(new Set(history.list()), new Set(snapshot));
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
      detectWindows: 0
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
    detectWindows: false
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
  assert.equal(config.get().detectWindows, false);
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
      listary: true
    };

    await writeFile(file, JSON.stringify({
      ...settings,
      disk: true,
      days: 15,
      ...legacy
    }));
    config.open(dir);
    assert.deepEqual(config.get(), {
      ...settings,
      hideMainWindow: false,
      detectWindows: true,
      keepDesktopPets: false
    });
    config.update({
      detectWindows: false
    });
    assert.deepEqual(JSON.parse(await readFile(file, "utf8")), {
      ...settings,
      hideMainWindow: false,
      keepDesktopPets: false,
      detectWindows: false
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
