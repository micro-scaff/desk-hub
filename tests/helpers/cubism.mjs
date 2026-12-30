import assert from "node:assert/strict";
import {
  readFileSync
} from "node:fs";
import {
  after,
  before
} from "node:test";
import {
  runInNewContext
} from "node:vm";

// 模拟浏览器的经典脚本环境，避免 Core 在 Node 测试中进入 CommonJS 分支。
const context = {
  atob,
  Float32Array
};

const path = new URL("../../vendor/cubism/Core/live2dcubismcore.min.js", import.meta.url);

runInNewContext(readFileSync(path, "utf8"), context);
Object.defineProperty(globalThis, "Live2DCubismCore", {
  configurable: true,
  value: context.Live2DCubismCore
});

const {
  CubismFramework
} = await import("@framework/live2dcubismframework");

before(async t => {

  // Core 的 WebAssembly 实例可能晚于脚本加载完成。
  await t.waitFor(() => {
    assert.ok(context.Live2DCubismCore.Version.csmGetVersion() > 0);
  });
  CubismFramework.startUp();
  CubismFramework.initialize();
});

after(() => {
  CubismFramework.dispose();
  CubismFramework.cleanUp();
  delete globalThis.Live2DCubismCore;
});
