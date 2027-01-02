/**
 * 在内存中验证双架构打包复用目录时的依赖切换，不调用编译器、npm 或真实文件系统。
 */
import {
  Arch
} from "electron-builder";

import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import {
  join
} from "node:path";
import test from "node:test";

const pack = new URL("../scripts/pack-win.ts", import.meta.url).href;

const cleanup = new URL("../scripts/cleanup-build-temp.ts", import.meta.url).href;

const stub = `data:text/javascript,${encodeURIComponent(`
  export const io = {};
  export const copyFileSync = () => {};
  export const cpSync = () => {};
  export const mkdtempSync = () => {};
  export const writeFileSync = () => {};
  export const rmSync = (...args) => io.remove(...args);
  export const execFileSync = (...args) => io.install(...args);
`)}`;

const helpers = {
  "./build-window-snapshot.ts": "snapshot",
  "./build-app-audio.ts": "audio",
  "./prepare-win7-sharp.ts": "sharp"
};

const loader = registerHooks({
  resolve(id, context, next) {
    const parent = context.parentURL;

    if ((id === "node:fs" && (parent === pack || parent === cleanup)) ||
      (id === "node:child_process" && parent === pack)) {
      return {
        shortCircuit: true,
        url: stub
      };
    }

    if (parent === pack && Object.hasOwn(helpers, id)) {
      const source = `import { io } from "${stub}"; export default (...args) => io.${helpers[id]}(...args);`;

      return {
        shortCircuit: true,
        url: `data:text/javascript,${encodeURIComponent(source)}`
      };
    }

    return next(id, context);
  }
});

const {
  io
} = await import(stub);

const {
  default: windowsInstaller
} = await import("../scripts/pack-win.ts");

loader.deregister();

const app = "mock windows app";

const main = join(app, "out", "main");

for (const win7 of [
  false,
  true
]) {
  for (const locked of [
    false,
    true
  ]) {
    test(`${win7 ? "Win7" : "Windows"} 切换架构时${locked ? "旧依赖重试耗尽则阻止安装" : "先清理旧依赖再安装目标运行时"}`, async t => {
      t.mock.property(process, "env", {
        npm_execpath: "mock-npm"
      });
      const first = win7 ? "ia32" : "x64";

      const second = win7 ? "x64" : "ia32";

      const {
        config
      } = windowsInstaller(app, [
        first,
        second
      ], win7);

      const events = [];

      const busy = Object.assign(new Error("DLL 占用"), {
        code: "EPERM"
      });

      io.remove = (path, options) => {
        assert.equal(path, join(app, "node_modules"));
        assert.ok(options.recursive && options.force);
        assert.ok(options.maxRetries > 0 && options.retryDelay > 0);
        events.push("清理");

        if (locked) {
          throw busy;
        }
      };

      io.install = (file, args, options) => {
        assert.equal(file, process.execPath);
        assert.equal(options.cwd, app);
        assert.equal(args[0], "mock-npm");
        assert.equal(args[1], "ci");
        assert.ok(args.includes("--os=win32"));
        events.push(args.find(arg => {
          return arg.startsWith("--cpu=");
        }));
      };

      io.snapshot = (arch, directory, legacy) => {
        assert.equal(directory, main);
        assert.equal(legacy, win7);
        events.push(`窗口 ${arch}`);
      };

      io.audio = (arch, directory) => {
        assert.equal(directory, main);
        events.push(`音频 ${arch}`);
      };

      io.sharp = (directory, arch) => {
        assert.equal(directory, app);
        events.push(`sharp ${arch}`);
      };

      /**
       * 按构建版本核对每种架构的安装步骤。
       * @param arch 当前预期的目标架构。
       * @returns 该架构的原生助手、依赖和兼容组件安装次序。
       */
      const expected = arch => {
        return win7 ? [
          `窗口 ${arch}`,
          `--cpu=${arch}`,
          `sharp ${arch}`
        ] : [
          `窗口 ${arch}`,
          `音频 ${arch}`,
          `--cpu=${arch}`
        ];
      };

      await config.beforePack({
        arch: Arch[first]
      });
      const task = config.beforePack({
        arch: Arch[second]
      });

      if (locked) {
        await assert.rejects(task, error => {
          return error === busy;
        });
      } else {
        await task;
      }

      assert.deepEqual(events, [
        ...expected(first),
        "清理",
        ...locked ? [] : expected(second)
      ]);
    });
  }
}
