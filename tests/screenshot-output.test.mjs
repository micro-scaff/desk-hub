import sharp from "sharp";

import assert from "node:assert/strict";
import {
  mkdtemp,
  rm,
  writeFile,
  readdir,
  readFile,
  rename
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
import sharedImages from "@/modules/screenshot/main/output/sharedImages";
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

test("同一毫秒并发快存排他创建，已保存的文件不被替换", async t => {
  const dir = await temp(t);

  const date = new Date();

  const first = await saveUnique(dir, png, date);

  const next = await Promise.all([
    saveUnique(dir, png, date),
    saveUnique(dir, png, date)
  ]);

  assert.equal(new Set([
    first,
    ...next
  ]).size, 3);
  assert.deepEqual(await readFile(first), png);
  await assert.rejects(saveUnique(join(dir, "missing"), png));
});

test("临时发送文件在退出和异常重启后清理，只清理专属文件", async t => {
  const dir = await temp(t);

  sharedImages.open(dir);
  const keep = join(dir, "outbox", "notes.png");

  const first = sharedImages.allocate();

  await writeFile(first, png);
  await writeFile(keep, png);
  sharedImages.clear();
  await assert.rejects(readFile(first));
  const second = sharedImages.allocate();

  await writeFile(second, png);
  sharedImages.open(dir);
  await assert.rejects(readFile(second));
  assert.deepEqual(await readFile(keep), png);
});

test("设置更新不允许通过参数替换本机目录或应用，未选目录不能自动保存", async t => {
  const dir = await temp(t);

  config.open(dir);
  assert.throws(() => {
    config.update({
      automatic: [
        "copy"
      ]
    });
  });
  assert.throws(() => {
    config.update({
      days: 0
    });
  });
  assert.throws(() => {
    config.update({
      args: [
        "\0"
      ]
    });
  });
  config.select("directory", dir);
  config.update({
    directory: "/elsewhere",
    application: "unknown.exe",
    automatic: [
      "copy"
    ]
  });
  config.open(dir);
  assert.equal(config.get().application, "");
  assert.equal(config.get().directory, dir);
  assert.deepEqual(config.get().automatic, [
    "copy"
  ]);
});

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
