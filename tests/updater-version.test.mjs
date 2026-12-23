import assert from "node:assert/strict";
import test from "node:test";

import isNewerVersion from "@/app/main/updater/isNewerVersion";
import parseReleaseVersion from "@/app/main/updater/parseReleaseVersion";

test("正式发布标题允许应用名称、v 前缀和外层空白", () => {
  assert.equal(parseReleaseVersion("0.0.0"), "0.0.0");
  assert.equal(parseReleaseVersion("v1.0.10"), "1.0.10");
  assert.equal(parseReleaseVersion("DeskHub 12.34.56"), "12.34.56");
  assert.equal(parseReleaseVersion("  DeskHub v2.3.0\n"), "2.3.0");
});

test("拒绝预发布版、带前导零的数字段和夹带版本号的任意文本", () => {
  for (const title of [
    null,
    undefined,
    123,
    {},
    "",
    "1.2",
    "1.2.3.4",
    "01.2.3",
    "1.02.3",
    "1.2.03",
    "DeskHub v1.2.3-rc.1",
    "1.2.3-beta",
    "1.2.3+build.42",
    "DeskHub1.2.3",
    "build-99-abcdef0",
    "更新 1.2.3",
    "1.2.3 发布说明"
  ]) {
    assert.throws(() => {
      parseReleaseVersion(title);
    }, /版本/);
  }
});

test("正式版本按主次补丁顺序逐段比较，版本相等不提示更新", () => {
  assert.equal(isNewerVersion("1.0.9", "1.0.10"), true);
  assert.equal(isNewerVersion("1.9.11", "1.10.0"), true);
  assert.equal(isNewerVersion("2.0.0", "1.99.99"), false);
  assert.equal(isNewerVersion("1.0.2", "1.0.2"), false);
});

test("超出安全整数范围的相邻版本仍按精确数值比较", () => {
  const older = "1.0.9007199254740992";

  const newer = "1.0.9007199254740993";

  assert.equal(isNewerVersion(older, newer), true);
  assert.equal(isNewerVersion(newer, older), false);
});
