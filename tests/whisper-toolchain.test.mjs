/** 用内存中的 VS 安装清单检查离线转写编译参数和 PE 校验时机。 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

const stub = `data:text/javascript,${encodeURIComponent(`
  export const io = {};
  export const existsSync = () => true;
  export const mkdirSync = () => {};
  export const readdirSync = () => io.versions;
  export const readFileSync = () => '{"transcription":[{}]}';
  export const copyFileSync = (...args) => io.copy(...args);
  export const execFileSync = (...args) => io.exec(...args);
  export const checkExecutable = (...args) => io.check(...args);
  export default source => source?.file ?? "model.bin";
`)}`;

const {
  io
} = await import(stub);

const dependencies = new Set([
  "node:child_process",
  "./download.ts",
  "node:fs",
  "./prepare-model.ts",
  "../check-win.ts"
]);

/**
 * 运行真实编译脚本，隔离下载、文件写入和系统命令。
 * @param t 测试上下文。
 * @param platform 模拟构建机平台。
 * @returns {Promise<void>} 脚本执行完毕后结束。
 */
async function prepare(t, platform) {
  t.mock.property(process, "platform", platform);
  t.mock.property(process, "arch", platform === "win32" ? "x64" : "arm64");
  t.mock.property(process, "env", {
    ProgramFiles: "VS"
  });
  t.mock.method(console, "info", t.mock.fn());
  const loader = registerHooks({
    resolve(id, context, next) {
      if (context.parentURL?.includes("/scripts/") && dependencies.has(id)) {
        return {
          url: stub,
          shortCircuit: true
        };
      }

      return next(id, context);
    }
  });

  try {
    await import(`../scripts/recorder/prepare-whisper.ts?test=${encodeURIComponent(t.name)}`);
  } finally {
    loader.deregister();
  }
}

test.beforeEach(t => {
  io.versions = [
    "14.52.37025",
    "14.44.35233"
  ];
  io.copy = t.mock.fn();
  io.check = t.mock.fn();
  io.exec = t.mock.fn(file => {
    if (file.endsWith("vswhere.exe")) {
      return JSON.stringify([
        {
          installationPath: "C:/VS Enterprise",
          installationVersion: "18.13"
        }
      ]);
    }
  });
});

test("Windows 编译两种架构时固定 v143，执行转写前校验兼容 Win7 的 PE", async t => {
  await prepare(t, "win32");
  assert.equal(io.check.mock.callCount(), 2);
  const configs = io.exec.mock.calls.filter(call => {
    return call.arguments[1][0] === "-S";
  });

  const archs = [
    "x64",
    "ia32"
  ];

  for (const [
    index,
    arch
  ] of archs.entries()) {
    const [
      ,
      args
    ] = configs[index].arguments;

    assert.equal(args[args.indexOf("-G") + 1], "Visual Studio 18 2026");
    assert.equal(args[args.indexOf("-A") + 1], arch === "x64" ? "x64" : "Win32");
    assert.equal(args[args.indexOf("-T") + 1], "v143,version=14.44.35233");
    assert.ok(args.includes("-DCMAKE_GENERATOR_INSTANCE=C:/VS Enterprise"));
    assert.deepEqual(io.check.mock.calls[index].arguments.slice(1), [
      arch,
      true
    ]);
  }
});

test("缺少 v143 时提前停止，不能按 VS 2026 默认工具集编译", async t => {
  io.versions = [
    "14.52.37025"
  ];
  await assert.rejects(prepare(t, "win32"), /v143 14\.44/u);
  assert.equal(io.exec.mock.callCount(), 1);
});

test("PE 校验失败时中止，不运行或复制不兼容的程序", async t => {
  io.check = () => {
    throw new Error("不兼容 Windows 7");
  };

  await assert.rejects(prepare(t, "win32"), /不兼容 Windows 7/u);
  assert.equal(io.copy.mock.callCount(), 0);
  assert.ok(io.exec.mock.calls.every(call => {
    return !call.arguments[0].endsWith("whisper-cli.exe");
  }));
});

test("macOS 编译不查询 VS，不设置 Windows 专用参数或检查 PE", async t => {
  await prepare(t, "darwin");
  assert.equal(io.check.mock.callCount(), 0);
  assert.ok(!io.exec.mock.calls.some(call => {
    const [
      file,
      args
    ] = call.arguments;

    return file.endsWith("vswhere.exe") || args.includes("-T") || args.includes("-A");
  }));
});
