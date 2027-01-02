/**
 * 模拟 Windows 构建机跨盘解压 FFmpeg，验证 tar 收到的归档名和解压目标。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

// 复用 Windows 路径规则，模拟已校验的缓存，在 tar 调用处截断流程。
const stub = `data:text/javascript,${encodeURIComponent(`
  import { win32 } from "node:path";
  export const { basename, dirname, join } = win32;
  export const resolve = (...args) => win32.resolve("D:/work space/desk-hub", ...args);
  export const io = {};
  export const existsSync = () => false;
  export const mkdtempSync = () => io.temp;
  export const execFileSync = (...args) => io.exec(...args);
  export const noop = () => {};
  export { noop as mkdirSync, noop as readFileSync };
  export { noop as chmodSync, noop as copyFileSync, noop as cpSync, noop as writeFileSync };
  export default noop;
`)}`;

const cached = `data:text/javascript,${encodeURIComponent(`
  import { resolve } from "${stub}";
  export default source => resolve(".cache/recorder", source.file);
`)}`;

const dependencies = new Set([
  "node:child_process",
  "node:fs",
  "node:path",
  "../cleanup-build-temp.ts",
  "./download.ts",
  "./bundle-captions.ts"
]);

const loader = registerHooks({
  resolve(id, context, next) {
    if (context.parentURL?.endsWith("/scripts/recorder/bundle.ts") && dependencies.has(id)) {
      return {
        url: id === "./download.ts" ? cached : stub,
        shortCircuit: true
      };
    }

    return next(id, context);
  }
});

const {
  default: bundle
} = await import("../scripts/recorder/bundle.ts");

loader.deregister();

const {
  io
} = await import(stub);

for (const arch of [
  "x64",
  "ia32"
]) {
  for (const win7 of [
    false,
    true
  ]) {
    test(`${win7 ? "Win7" : "Windows"} ${arch} 跨盘解压时 tar 只接收归档文件名`, async t => {
      t.mock.property(process, "platform", "win32");
      const legacy = win7 || arch === "ia32";

      const failure = new Error("模拟解压失败");

      io.temp = "C:\\Users\\Runner Name\\Temp\\deskhub-ffmpeg-test";
      io.exec = t.mock.fn(() => {
        throw failure;
      });
      await assert.rejects(bundle("output", "win32", arch, win7), error => {
        return error === failure;
      });
      const [
        exe,
        args,
        options
      ] = io.exec.mock.calls[0].arguments;

      assert.equal(exe, "tar.exe");
      assert.deepEqual(args, [
        "-xzf",
        `win32-${arch}-${legacy ? "4.1.0" : "9.0.2"}.tgz`,
        "-C",
        io.temp,
        ...legacy ? [
          "package/ffmpeg.exe"
        ] : [
          "package/bin/ffmpeg.exe",
          "package/BUILDINFO.json"
        ]
      ]);
      assert.equal(options.cwd, "D:\\work space\\desk-hub\\.cache\\recorder");
    });
  }
}
