/**
 * 在 macOS 上用项目构建所需的 SDK 验证截图原生热键处理。
 */
import {
  execFileSync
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

test("原生截图热键严格区分 Fn + F1、单按 F1 与数字行 Fn + 1", {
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
  execFileSync(executable);
});
