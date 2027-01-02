/**
 * 模拟 Windows 原生助手构建流程，验证临时目录被占用时仍能保留真实构建结果。
 */
import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import {
  join
} from "node:path";
import test from "node:test";

// 仅替换脚本对编译器、文件系统和 PE 校验的调用，不创建或删除真实文件。
const stub = `data:text/javascript,${encodeURIComponent(`
  export const io = {};
  export const existsSync = () => io.available;
  export const mkdtempSync = () => io.temp;
  export const readdirSync = () => io.versions;
  export const writeFileSync = (_file, command) => { io.command = command; };
  export const execFileSync = file => io.exec(file);
  export const checkExecutable = (...args) => io.check(...args);
  export const copyFileSync = (...args) => io.copy(...args);
  export const rmSync = (...args) => io.remove(...args);
`)}`;

const scripts = new URL("../scripts/", import.meta.url).href;

const dependencies = new Set([
  "node:fs",
  "node:child_process",
  "./check-win.ts"
]);

const loader = registerHooks({
  resolve(id, context, next) {
    if (context.parentURL?.startsWith(scripts) && dependencies.has(id)) {
      return {
        url: stub,
        shortCircuit: true
      };
    }

    return next(id, context);
  }
});

const {
  io
} = await import(stub);

const {
  default: buildAudio
} = await import("../scripts/build-app-audio.ts");

const {
  default: buildSnapshot
} = await import("../scripts/build-window-snapshot.ts");

loader.deregister();

/**
 * 在指定阶段注入独立的原始错误，临时目录删除则始终模拟重试耗尽后的 EPERM。
 * @param t 当前测试上下文。
 * @param build 原生助手构建入口。
 * @param target 正式产物文件名。
 * @param arch 目标架构。
 * @param failure 故障阶段，空串表示构建成功。
 * @returns {void} 无返回值。
 */
function verifyCleanup(t, build, target, arch, failure) {
  t.mock.property(process, "platform", "win32");
  t.mock.property(process, "env", {
    ProgramFiles: "MSVC"
  });
  const warn = t.mock.method(console, "warn", t.mock.fn());

  const output = join("mock-output", target);

  const original = Object.assign(new Error(failure), {
    code: "EPERM"
  });

  const steps = [];

  /**
   * 记录构建顺序，在故障步骤抛出同一个错误对象以校验异常未被覆盖。
   * @param name 当前构建步骤。
   * @returns {void} 无返回值。
   */
  function step(name) {
    steps.push(name);

    if (failure === name) {
      throw original;
    }
  }

  io.temp = "mock-temp";
  io.available = failure !== "删除旧产物";

  io.exec = file => {
    if (!io.available) {
      throw Object.assign(new Error(file), {
        code: "ENOENT"
      });
    }

    if (file.endsWith("vswhere.exe")) {
      return "MSVC";
    }

    assert.equal(file, "cmd.exe");
    step("编译");
  };

  io.check = (file, machine) => {
    assert.equal(file, join(io.temp, target));
    assert.equal(machine, arch);
    step("校验");
  };

  io.copy = (file, destination) => {
    if (destination !== output) {
      return;
    }

    assert.equal(file, join(io.temp, target));
    step("复制");
  };

  io.remove = t.mock.fn(path => {
    if (path === output) {
      step("删除旧产物");
    }

    steps.push("清理");

    throw Object.assign(new Error(path), {
      code: "EPERM"
    });
  });

  if (failure) {
    assert.throws(() => {
      build(arch, "mock-output");
    }, error => {
      return error === original;
    });
  } else {
    build(arch, "mock-output");
    assert.deepEqual(steps, [
      "编译",
      "校验",
      "复制",
      "清理"
    ]);
  }

  if (io.available || build === buildSnapshot) {
    const [
      path,
      options
    ] = io.remove.mock.calls.at(-1).arguments;

    assert.equal(path, io.temp);
    assert.equal(options.recursive, true);
    assert.equal(options.force, true);
    assert.ok(options.maxRetries > 0 && options.retryDelay > 0);
    assert.ok(warn.mock.callCount() > 0);
  }
}

const builders = Object.entries({
  "app-audio.exe": buildAudio,
  "window-snapshot.exe": buildSnapshot
});

for (const [
  target,
  build
] of builders) {
  for (const arch of [
    "x64",
    "ia32"
  ]) {
    for (const failure of [
      "",
      "编译",
      "校验",
      "复制",
      "删除旧产物"
    ]) {
      test(`${target} ${arch} 临时清理受阻时${failure ? `保留${failure}错误` : "仅警告并完成构建"}`, t => {
        verifyCleanup(t, build, target, arch, failure);
      });
    }
  }
}

for (const arch of [
  "x64",
  "ia32"
]) {
  test(`Win7 ${arch} 窗口助手指定已安装的 v143 补丁，拒绝切换到新版编译器`, t => {
    t.mock.property(process, "platform", "win32");
    t.mock.property(process, "env", {
      ProgramFiles: "MSVC",
      GITHUB_ACTIONS: "true"
    });
    io.temp = "mock-temp";
    io.available = true;
    io.versions = [
      "14.52.37025",
      "14.44.35207",
      "14.44.35233"
    ];

    io.exec = file => {
      if (file.endsWith("vswhere.exe")) {
        return JSON.stringify([
          {
            installationPath: "MSVC",
            installationVersion: "18.13"
          }
        ]);
      }

      if (file !== "cmd.exe") {
        throw Object.assign(new Error(file), {
          code: "ENOENT"
        });
      }
    };

    io.copy = t.mock.fn();
    io.remove = t.mock.fn();
    io.check = t.mock.fn();
    buildSnapshot(arch, "mock-output", true);
    assert.ok(io.command.includes(`"%DESKHUB_VCVARS%" ${arch === "x64" ? "x64" : "x64_x86"} -vcvars_ver=14.44.35233`));
    assert.equal(io.check.mock.calls[0].arguments[2], true);

    io.versions = [
      "14.52.37025"
    ];
    assert.throws(() => {
      buildSnapshot(arch, "mock-output", true);
    }, /v143 14\.44/u);
    buildSnapshot(arch, "mock-output");
    assert.ok(!io.command.includes("-vcvars_ver="));
  });
}
