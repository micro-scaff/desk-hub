import assert from "node:assert/strict";
import childProcess from "node:child_process";
import {
  EventEmitter
} from "node:events";
import {
  syncBuiltinESMExports
} from "node:module";
import test from "node:test";

import launchInstaller from "@/app/main/updater/launchInstaller";

const directory = String.raw`C:\用户\缓存 & 下载 (1)`;

const installer = `${directory}\\DeskHub-1.2.0-Windows-10-11.exe`;

function mockLaunch(t) {
  // eslint-disable-next-line unicorn/prefer-event-target -- 模拟 Node 子进程的 spawn 与 error 事件。
  const child = new EventEmitter();

  child.unref = t.mock.fn();
  const spawn = t.mock.method(childProcess, "spawn", () => {
    return child;
  });

  syncBuiltinESMExports();
  t.after(() => {
    spawn.mock.restore();
    syncBuiltinESMExports();
  });

  return {
    child,
    spawn
  };
}

test("Windows 更新独立启动 NSIS，不经命令行解析路径，沿用原安装目录和权限范围", async t => {
  const {
    child,
    spawn
  } = mockLaunch(t);

  const started = launchInstaller(installer);

  assert.deepEqual(spawn.mock.calls[0].arguments, [
    installer,
    [
      "/S",
      "--updated",
      "--force-run"
    ],
    {
      cwd: directory,
      detached: true,
      shell: false,
      stdio: "ignore"
    }
  ]);
  assert.equal(child.unref.mock.callCount(), 0);
  child.emit("spawn");
  await started;
  assert.equal(child.unref.mock.callCount(), 1);
});

test("Windows 安装包无法启动时通知调用方保留应用", async t => {
  const {
    child
  } = mockLaunch(t);

  const started = launchInstaller(installer);

  child.emit("error", new Error("EACCES"));
  await assert.rejects(started, /EACCES/);
  assert.equal(child.unref.mock.callCount(), 0);
});

test("拒绝从系统搜索路径启动安装包或执行其他脚本", async t => {
  const {
    spawn
  } = mockLaunch(t);

  await assert.rejects(launchInstaller("DeskHub.exe"), /路径无效/);
  await assert.rejects(launchInstaller(`${installer}.cmd`), /路径无效/);
  assert.equal(spawn.mock.callCount(), 0);
});
