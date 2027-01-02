/**
 * 在内存中模拟 LibreOffice 镜像提取和下载锁释放，不挂载镜像或访问实际构建目录。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const stub = `data:text/javascript,${encodeURIComponent(`
  export const io = {};
  export const mkdtempSync = () => "temp";
  export const mkdirSync = () => {};
  export const existsSync = () => io.mounted;
  export const globSync = () => ["program/soffice.com"];
  export const cpSync = () => {};
  export const execFileSync = (...args) => io.run(...args);
  export const rmSync = (...args) => io.remove(...args);
  export const rm = async (...args) => io.remove(...args);
  export const setTimeout = async () => {};
  export default async function windowsRuntime() {}
`)}`;

const dependencies = new Set([
  "./windowsRuntime.ts",
  "node:child_process",
  "node:fs",
  "node:fs/promises",
  "node:timers/promises"
]);

const scripts = new URL("../scripts/", import.meta.url).href;

const loader = registerHooks({
  resolve(id, context, next) {
    if (context.parentURL?.startsWith(scripts) && dependencies.has(id)) {
      return {
        shortCircuit: true,
        url: stub
      };
    }

    return next(id, context);
  }
});

const {
  io
} = await import(stub);

const {
  default: extractOffice
} = await import("../scripts/office/extract.ts");

const {
  default: releaseDownload
} = await import("../scripts/office/releaseDownload.ts");

loader.deregister();

for (const failed of [
  false,
  true
]) {
  test(`Windows 临时目录占用时${failed ? "保留 MSI 解包错误" : "保留成功结果"}`, async t => {
    t.mock.property(process, "platform", "win32");
    const warn = t.mock.method(console, "warn", t.mock.fn());

    const failure = new Error("MSI 解包失败");

    io.run = command => {
      assert.equal(command, "msiexec.exe");

      if (failed) {
        throw failure;
      }
    };

    io.remove = t.mock.fn(() => {
      throw Object.assign(new Error("占用"), {
        code: "EPERM"
      });
    });
    const task = extractOffice("office.msi", "output", false);

    if (failed) {
      await assert.rejects(task, error => {
        return error === failure;
      });
    } else {
      await task;
    }

    const [
      folder,
      options
    ] = io.remove.mock.calls[0].arguments;

    assert.equal(folder, "temp");
    assert.ok(options.recursive && options.maxRetries > 0);
    assert.equal(warn.mock.callCount(), 1);
  });
}

test("macOS 卸载镜像失败时保留原错且不递归删除挂载目录", async t => {
  const failure = new Error("卸载失败");

  io.mounted = true;
  io.remove = t.mock.fn();

  io.run = (_command, args) => {
    if (args[0] === "detach") {
      throw failure;
    }
  };

  await assert.rejects(extractOffice("office.dmg", "output", true), error => {
    return error === failure;
  });
  assert.equal(io.remove.mock.callCount(), 0);
});

test("下载锁持续占用时只重试删除锁文件，达到上限后警告", async t => {
  const warn = t.mock.method(console, "warn", t.mock.fn());

  io.remove = t.mock.fn(() => {
    throw Object.assign(new Error("占用"), {
      code: "EBUSY"
    });
  });
  await releaseDownload("office.msi.lock");
  assert.equal(warn.mock.callCount(), 1);
  assert.equal(io.remove.mock.callCount(), 4);

  for (const call of io.remove.mock.calls) {
    assert.deepEqual(call.arguments, [
      "office.msi.lock",
      {
        force: true
      }
    ]);
  }
});
