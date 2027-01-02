/** 验证 Windows 打包检查和两次封装之间允许回收的目录范围。 */
import assert from "node:assert/strict";
import {
  execFileSync
} from "node:child_process";
import fs from "node:fs";
import fsp from "node:fs/promises";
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
  fileURLToPath
} from "node:url";

import windowsInstaller from "../scripts/pack-win.ts";
import {
  checkWindowsSpace
} from "../scripts/windows-artifacts.ts";

const gib = 1024 ** 3;

const {
  config
} = windowsInstaller("app", [
  "x64",
  "ia32"
], false);

test("打包前分别检查输出盘和临时盘，NSIS 预估不足只告警，磁盘已满时停止", async t => {
  const output = join(tmpdir(), "DeskHub output");

  const warn = t.mock.method(console, "warn", t.mock.fn());

  t.mock.method(console, "info", t.mock.fn());
  t.mock.method(fsp, "mkdir", t.mock.fn());
  let free = 6;

  const query = t.mock.method(fsp, "statfs", async directory => {
    return {
      bsize: gib,
      bavail: directory === tmpdir() ? 3 : free
    };
  });

  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });
  await checkWindowsSpace("Win7", output, 2);
  assert.deepEqual(query.mock.calls.map(call => {
    return call.arguments[0];
  }), [
    output,
    tmpdir()
  ]);
  assert.equal(warn.mock.callCount(), 1);

  const event = {
    targetPresentableName: "nsis"
  };

  free = 3;
  await config.artifactBuildStarted(event);
  assert.equal(warn.mock.callCount(), 2);
  free = 0;
  await assert.rejects(config.artifactBuildStarted(event), /磁盘已满/u);

  const unsupported = Object.assign(new Error("未提供卷信息"), {
    code: "ENOSYS"
  });

  query.mock.mockImplementation(async () => {
    throw unsupported;
  });
  await config.artifactBuildStarted(event);
  assert.equal(warn.mock.callCount(), 4);
  unsupported.code = "ENOSPC";
  await assert.rejects(config.artifactBuildStarted(event), {
    code: "ENOSPC"
  });
});

test("安装包按单文件体积校验，GitHub 发布拒绝空包和达到 2 GiB 的附件", t => {
  t.mock.property(process, "env", {
    GITHUB_ACTIONS: "true"
  });
  t.mock.method(console, "info", t.mock.fn());
  const warn = t.mock.method(console, "warn", t.mock.fn());

  let size = 2 * gib - 1;

  t.mock.method(fs, "statSync", () => {
    return {
      size,
      isFile() {
        return true;
      }
    };
  });
  syncBuiltinESMExports();
  t.after(() => {
    t.mock.restoreAll();
    syncBuiltinESMExports();
  });

  const check = () => {
    config.artifactBuildCompleted({
      file: "DeskHub.exe"
    });
  };

  check();
  size++;
  assert.throws(check, /2 GiB/u);
  config.artifactBuildCompleted({
    file: "DeskHub.exe.blockmap"
  });
  process.env.GITHUB_ACTIONS = "false";
  check();
  assert.equal(warn.mock.callCount(), 1);
  size = 0;
  assert.throws(check, /为空/u);
});

test("切换到 Win7 之前只清理两个常规版解包目录，重复执行不影响安装包", t => {
  const cwd = fs.mkdtempSync(join(tmpdir(), "deskhub-release-"));

  t.after(() => {
    fs.rmSync(cwd, {
      recursive: true,
      force: true
    });
  });
  const dir = join(cwd, "release/windows");

  for (const name of [
    "win-unpacked",
    "win-ia32-unpacked",
    "other"
  ]) {
    fs.mkdirSync(join(dir, name), {
      recursive: true
    });
    fs.writeFileSync(join(dir, name, "DeskHub.exe"), "test");
  }

  fs.writeFileSync(join(dir, "setup.exe"), "installer");
  fs.writeFileSync(join(dir, "setup.exe.blockmap"), "metadata");
  const script = fileURLToPath(new URL("../scripts/cleanup-windows-output.ts", import.meta.url));

  for (let i = 0; i < 2; i++) {
    execFileSync(process.execPath, [
      script
    ], {
      cwd,
      windowsHide: true
    });
    assert.deepEqual(new Set(fs.readdirSync(dir)), new Set([
      "other",
      "setup.exe",
      "setup.exe.blockmap"
    ]));
  }
});
