/**
 * 使用临时资源验证本地字幕程序和模型的探测顺序。
 */
import assert from "node:assert/strict";
import {
  mkdir,
  writeFile
} from "node:fs/promises";
import {
  join
} from "node:path";
import test from "node:test";

import checkEngine from "@/modules/screen-recorder/services/checkEngine";
import localEngine from "@/modules/screen-recorder/main/media/localEngine";
import scratch from "@/modules/screen-recorder/main/media/scratch";

test("本机字幕优先采用显式环境路径和已下载模型，忽略空文件和目录并保留安装包回退", async t => {
  const prior = {
    ...process.env
  };

  const previous = process.resourcesPath;

  t.after(() => {
    if (previous === undefined) {
      delete process.resourcesPath;
    } else {
      process.resourcesPath = previous;
    }

    for (const key of [
      "DESKHUB_WHISPER",
      "DESKHUB_WHISPER_MODEL"
    ]) {
      if (prior[key] === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = prior[key];
      }
    }
  });

  await scratch(async root => {
    process.resourcesPath = join(root, "app");
    const resources = join(process.resourcesPath, "recorder");

    const app = {
      cli: join(resources, process.platform === "win32" ? "whisper-cli.exe" : "whisper-cli"),
      model: join(resources, "ggml-base.bin")
    };

    const local = join(root, "ggml-base.bin");

    const override = {
      cli: process.execPath,
      model: join(root, "custom.bin")
    };

    await mkdir(resources, {
      recursive: true
    });
    await writeFile(app.cli, "test", {
      mode: 0o700
    });
    await writeFile(app.model, "built-in");
    await writeFile(local, "");
    process.env.DESKHUB_WHISPER = root;
    process.env.DESKHUB_WHISPER_MODEL = root;
    assert.deepEqual(localEngine(root), app);

    await writeFile(local, "downloaded");
    assert.equal(localEngine(root).model, local);
    await writeFile(override.model, "existing");
    process.env.DESKHUB_WHISPER = override.cli;
    process.env.DESKHUB_WHISPER_MODEL = override.model;
    assert.deepEqual(localEngine(root), override);

    delete process.resourcesPath;
    delete process.env.DESKHUB_WHISPER_MODEL;
    t.mock.method(process, "cwd", () => {
      return root;
    });
    const cache = join(root, ".cache", "recorder");

    const cached = join(cache, "ggml-base.bin");

    await mkdir(cache, {
      recursive: true
    });
    await writeFile(cached, "cached");
    assert.equal(localEngine(join(root, "profile")).model, cached);
  });
});

test("录制和编辑共用字幕状态，资源齐全时无需选择文件或联网，缺失时提示相应操作", async t => {
  const state = {
    cli: "installed",
    model: "ready"
  };

  t.after(() => {
    delete globalThis.window;
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        recorder: {
          engine: () => {
            return state;
          },
          configure: assert.fail
        }
      }
    }
  });

  await checkEngine();
  state.model = "";
  await assert.rejects(checkEngine(), /下载离线字幕资源/u);
  state.cli = "";
  await assert.rejects(checkEngine(), /更新应用/u);
});
