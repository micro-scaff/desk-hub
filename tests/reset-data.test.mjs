/** 隔离验证应用重置中的档案保留、清理边界和目录链接保护。 */
import assert from "node:assert/strict";
import {
  randomUUID
} from "node:crypto";
import fs from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  dirname,
  join
} from "node:path";
import test from "node:test";

import clearAppData from "@/app/main/reset/clearAppData";

const archive = join("resources", "pets", "v2", "home.json");

const previous = join("resources", "pets", "data.json");

const legacy = join("modules", "pets", "data.json");

function setup(t) {
  const dir = fs.mkdtempSync(join(tmpdir(), "deskhub-reset-"));

  t.after(() => {
    fs.rmSync(dir, {
      recursive: true,
      force: true
    });
  });
  const root = join(dir, "应用数据");

  const outside = join(dir, "个人文件");

  fs.mkdirSync(root);
  fs.mkdirSync(outside);

  function write(name, content = "待清理") {
    const file = join(root, name);

    fs.mkdirSync(dirname(file), {
      recursive: true
    });
    fs.writeFileSync(file, content);
  }

  return {
    root,
    outside,
    write
  };
}

test("完整重置删除应用存档、资源、缓存、内部备份和临时文件，保留目录外文件和无关条目", async t => {
  const {
    root, outside, write
  } = setup(t);

  for (const name of [
    "settings.json",
    "onboarding.json",
    "modules/notes/data.json",
    "modules/tasks/data.json",
    "modules/calendar/data.json",
    "resources/images/图片.png",
    "backups/before-import.xlsx",
    "screen-recorder/settings.json",
    "office-cache/document.pdf",
    "windows-update/installer.exe",
    "settings.json.tmp",
    "onboarding.json.tmp",
    `.${randomUUID()}.tmp`,
    ".import-Aa0123/original",
    archive,
    previous,
    legacy
  ]) {
    write(name);
  }

  write("other.tmp", "保留");
  const exported = join(outside, "导出.xlsx");

  fs.writeFileSync(exported, "已导出");
  await clearAppData(root, true);
  await clearAppData(root, true);
  assert.deepEqual(fs.readdirSync(root), [
    "other.tmp"
  ]);
  assert.equal(fs.readFileSync(exported, "utf8"), "已导出");
});

test("保留宠物时原位保留各版档案的原始字节，清除同目录中的临时副本", async t => {
  const {
    root, write
  } = setup(t);

  // 损坏的存档也不能被解析、覆盖或替换成旧档。
  const content = Buffer.from("{\"cat\": {\"name\": \"奶糖\"");

  write(archive, content);
  write(legacy, "初版");
  write(previous, "前版");
  write("resources/pets/v2/home.json.tmp");
  write("modules/pets/.import-012abc/original");
  write("resources/pets/.import-012abc/original");
  write("resources/images/便签.png");
  write("backups/before-import.xlsx");
  write("modules/notes/data.json");
  write("settings.json");
  await clearAppData(root, false);
  await clearAppData(root, false);
  assert.deepEqual(new Set(fs.readdirSync(root, {
    recursive: true
  })), new Set([
    "resources",
    dirname(previous),
    previous,
    "modules",
    dirname(legacy),
    legacy,
    dirname(archive),
    archive
  ]));
  assert.deepEqual(fs.readFileSync(join(root, archive)), content);
  assert.equal(fs.readFileSync(join(root, previous), "utf8"), "前版");
  assert.equal(fs.readFileSync(join(root, legacy), "utf8"), "初版");
});

test("仅有旧宠物档案时原位保留，无档时不创建空档", async t => {
  const {
    root, write
  } = setup(t);

  write(legacy, "唯一副本");
  await clearAppData(root, false);
  assert.equal(fs.readFileSync(join(root, legacy), "utf8"), "唯一副本");
  assert.equal(fs.existsSync(join(root, "resources")), false);
  await clearAppData(root, true);
  write("resources/pets/data.json.tmp");
  await clearAppData(root, false);
  assert.deepEqual(fs.readdirSync(root), []);
});

test("宠物目录链接不能用于保留档案，完整重置只删除链接并保留外部文件", async t => {
  const {
    root, outside, write
  } = setup(t);

  const target = join(outside, "home.json");

  fs.writeFileSync(target, "外部文件");
  write("settings.json");
  fs.mkdirSync(join(root, "resources", "pets"), {
    recursive: true
  });
  fs.symlinkSync(outside, join(root, dirname(archive)), "junction");
  await assert.rejects(clearAppData(root, false), /宠物存档目录/u);
  assert.ok(fs.existsSync(join(root, "settings.json")));
  await clearAppData(root, true);
  assert.deepEqual(fs.readdirSync(root), []);
  assert.equal(fs.readFileSync(target, "utf8"), "外部文件");
});
