import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import {
  join
} from "node:path";
import test from "node:test";

// 不在测试机上实际加载其他架构的 .node 文件。WASM 和模型使用项目自带的完整文件。
async function simulate(t, platform, arch, nativeError) {
  t.mock.property(process, "platform", platform);
  t.mock.property(process, "arch", arch);

  const imports = [];

  const loader = registerHooks({
    resolve(id, context, next) {
      if (id === "onnxruntime-node") {
        imports.push(id);

        if (nativeError) {
          throw nativeError;
        }

        return {
          shortCircuit: true,
          url: "data:text/javascript,export const InferenceSession = { create() { throw new Error('invalid model') } }"
        };
      }

      if (id === "onnxruntime-web") {
        imports.push(id);
      }

      const result = next(id, context);

      // 每种场景使用独立的模块实例，避免上次测试缓存的模型或运行时干扰验证。
      if (id === "@/shared/inference") {
        result.url += `?${encodeURIComponent(t.name)}`;
      }

      return result;
    }
  });

  t.after(() => {
    loader.deregister();
  });

  const {
    inferImage
  } = await import("@/shared/inference");

  function run(name, height = 64, order = "bgr") {
    return inferImage(join(import.meta.dirname, "../resources/models", name), {
      data: new Uint8Array(64 * height * 3),
      info: {
        width: 64,
        height
      }
    }, {
      order
    });
  }

  return {
    imports,
    run
  };
}

const detection = "ch_PP-OCRv4_det_infer.onnx";

function check(output, length) {
  assert.equal(output.length, length);
  assert.ok(output.every(value => {
    return Number.isFinite(value);
  }));
}

test("32 位 Windows 使用本地 WASM 完成文字检测、文字识别和人像分割", async t => {
  const {
    run, imports
  } = await simulate(t, "win32", "ia32");

  check(await run(detection), 64 * 64);

  // 宽度为 64 的文字行对应 8 个时间步，每步输出 6625 个字符类别的概率。
  check(await run("ch_PP-OCRv4_rec_infer.onnx", 48), 8 * 6625);
  check(await run("modnet.onnx", 64, "rgb"), 64 * 64);
  assert.deepEqual(imports, [
    "onnxruntime-web"
  ]);
});

const missingDll = Object.assign(new Error("The specified module could not be found"), {
  code: "ERR_DLOPEN_FAILED"
});

test("Windows x64 缺少原生 DLL 时只回退一次，两个工具共用单线程 WASM", async t => {
  const warn = t.mock.method(console, "warn", t.mock.fn());

  const {
    run, imports
  } = await simulate(t, "win32", "x64", missingDll);

  const outputs = await Promise.all([
    run(detection),
    run("modnet.onnx", 64, "rgb")
  ]);

  for (const output of outputs) {
    check(output, 64 * 64);
  }

  assert.deepEqual(imports, [
    "onnxruntime-node",
    "onnxruntime-web"
  ]);
  assert.equal(warn.mock.callCount(), 1);
  assert.equal(warn.mock.calls[0].arguments[1], missingDll);
  const {
    env
  } = await import("onnxruntime-web");

  assert.equal(env.wasm.numThreads, 1);
});

test("Windows x64 优先加载原生库，模型损坏时直接报告错误", async t => {
  const {
    run, imports
  } = await simulate(t, "win32", "x64");

  await assert.rejects(run(detection), /invalid model/u);
  assert.deepEqual(imports, [
    "onnxruntime-node"
  ]);
});

function systemVersion(t, version) {
  Object.defineProperty(process, "getSystemVersion", {
    configurable: true,
    value: () => {
      return version;
    }
  });
  t.after(() => {
    delete process.getSystemVersion;
  });
}

for (const version of [
  "12.7.6",
  "13.3.1"
]) {
  test(`macOS ${version} 直接使用本地 WASM 识别文字和人像`, async t => {
    systemVersion(t, version);
    const {
      run, imports
    } = await simulate(t, "darwin", "arm64");

    check(await run(detection), 64 * 64);
    check(await run("ch_PP-OCRv4_rec_infer.onnx", 48), 8 * 6625);
    check(await run("modnet.onnx", 64, "rgb"), 64 * 64);
    assert.deepEqual(imports, [
      "onnxruntime-web"
    ]);
  });
}

test("macOS 13.4 仍优先使用原生库，加载失败后两个工具共享离线 WASM", async t => {
  systemVersion(t, "13.4");
  const warn = t.mock.method(console, "warn", t.mock.fn());

  const {
    run, imports
  } = await simulate(t, "darwin", "arm64", missingDll);

  check(await run(detection), 64 * 64);
  check(await run("modnet.onnx", 64, "rgb"), 64 * 64);
  assert.deepEqual(imports, [
    "onnxruntime-node",
    "onnxruntime-web"
  ]);
  assert.equal(warn.mock.callCount(), 1);
});

test("较新 macOS 的模型错误不会触发运行库回退", async t => {
  systemVersion(t, "14.0.0");
  const {
    run, imports
  } = await simulate(t, "darwin", "arm64");

  await assert.rejects(run(detection), /invalid model/u);
  assert.deepEqual(imports, [
    "onnxruntime-node"
  ]);
});
