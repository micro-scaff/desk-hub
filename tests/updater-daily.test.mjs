import assert from "node:assert/strict";
import {
  mkdtempSync,
  rmSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import dailyCheck from "@/app/main/updater/dailyCheck";
import {
  defaultSettings,
  parseSettings,
  patchSettings
} from "@/settings/schema";

test("旧配置默认开启自动检查，关闭状态保存后可恢复", () => {
  const original = defaultSettings(false);

  assert.equal(parseSettings({}, false).autoCheckUpdates, true);
  const saved = patchSettings(original, {
    autoCheckUpdates: false
  }, false);

  assert.equal(parseSettings(saved, false).autoCheckUpdates, false);
});

test("Windows 关闭开关即取消自动检查，跨日、重启与手动检查共享本地日期", t => {
  t.mock.timers.enable({
    apis: [
      "Date",
      "setTimeout"
    ],
    now: new Date(2026, 11, 31, 23, 59, 40).getTime()
  });

  const dir = mkdtempSync(join(tmpdir(), "daily-"));

  t.after(() => {
    rmSync(dir, {
      recursive: true,
      force: true
    });
  });
  const check = t.mock.fn();

  const first = dailyCheck(dir, check);

  first.enable(true);
  first.enable(false);
  t.mock.timers.tick(5000);
  assert.equal(check.mock.callCount(), 0);
  first.enable(true);
  t.mock.timers.tick(5000);
  assert.equal(check.mock.callCount(), 1);
  first.enable(false);
  const restart = dailyCheck(dir, check);

  restart.enable(true);
  t.mock.timers.tick(5000);
  assert.equal(check.mock.callCount(), 1);
  t.mock.timers.tick(10_000);
  assert.equal(check.mock.callCount(), 2);
  restart.enable(false);
  t.mock.timers.tick(86_400_000);
  restart.mark();
  restart.enable(true);
  t.mock.timers.tick(5000);
  assert.equal(check.mock.callCount(), 2);
  restart.enable(false);
});
