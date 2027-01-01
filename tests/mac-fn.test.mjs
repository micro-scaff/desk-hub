/**
 * 在 macOS 上用项目构建所需的 SDK 验证截图原生热键处理和可选计时。
 */
import assert from "node:assert/strict";
import {
  execFileSync,
  spawnSync
} from "node:child_process";
import {
  mkdtempSync,
  rmSync
} from "node:fs";
import {
  tmpdir
} from "node:os";
import {
  dirname,
  join,
  resolve
} from "node:path";
import test from "node:test";

test("原生截图热键区分 Fn + F1、单按 F1 与 Fn + 1，诊断不改变快速重按的处理", {
  skip: process.platform !== "darwin"
}, t => {
  const directory = mkdtempSync(join(tmpdir(), "deskhub-mac-fn-"));

  t.after(() => {
    rmSync(directory, {
      recursive: true,
      force: true
    });
  });
  const executable = join(directory, "mac-fn");

  // 与原生模块共用 Node 头文件，独立运行时不加载未使用的 Node API。
  execFileSync("xcrun", [
    "clang",
    "-std=c11",
    "-O2",
    "-I",
    resolve(dirname(process.execPath), "../include/node"),
    "-framework",
    "Carbon",
    "-framework",
    "ApplicationServices",
    "-Wl,-dead_strip",
    "-Wl,-undefined,dynamic_lookup",
    join(import.meta.dirname, "fixtures/mac-fn.c"),
    "-o",
    executable
  ]);

  for (const enabled of [
    "0",
    "1"
  ]) {
    const result = spawnSync(executable, [], {
      env: {
        ...process.env,
        DESKHUB_CAPTURE_TIMING: enabled
      },
      encoding: "utf8"
    });

    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stdout, "");

    if (enabled === "0") {
      assert.equal(result.stderr, "");

      continue;
    }

    const prefix = "[DeskHub shortcut ms] ";

    const samples = result.stderr.trim().split("\n").map(line => {
      assert.ok(line.startsWith(prefix));

      return JSON.parse(line.slice(prefix.length));
    });

    assert.deepEqual(samples, [
      {
        filtered: 1
      },
      {
        dropped: 1
      },
      {
        eventToNative: 6,
        nativeToJs: 17
      }
    ]);
  }
});
