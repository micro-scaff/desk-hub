/**
 * 验证保存目录设置与当前录制的写入和空间检查保持一致。
 */
import assert from "node:assert/strict";
import {
  readFile,
  writeFile
} from "node:fs/promises";
import {
  registerHooks
} from "node:module";
import {
  join
} from "node:path";
import test from "node:test";

import recordingStore from "@/modules/screen-recorder/main/media/recordingStore";
import scratch from "@/modules/screen-recorder/main/media/scratch";

// 仅替换系统目录选择框，读写偏好和新建录制仍使用真实的临时目录。
const mock = "data:text/javascript,export const dialog = {}";

const loader = registerHooks({
  resolve(specifier, context, next) {
    return specifier === "electron" ? {
      url: mock,
      shortCircuit: true
    } : next(specifier, context);
  }
});

const {
  dialog
} = await import(mock);

const {
  default: preferences
} = await import("@/modules/screen-recorder/main/media/preferences");

loader.deregister();

test("恢复默认目录不改动字幕资源配置，当前录制仍在原目录写入并检查空间", async t => {
  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now: new Date(2027, 0, 2, 10, 30, 25).getTime()
  });

  const fileStem = "2027-01-02-10-30-25";

  await scratch(async root => {
    const movies = join(root, "Movies");

    const original = join(movies, "DeskHub");

    const custom = join(root, "新目录");

    const file = join(root, "settings.json");

    const prefs = preferences({}, root, movies);

    assert.equal(await prefs.directory("default"), original);
    assert.equal(await prefs.directory(false), original);
    await assert.rejects(readFile(file), {
      code: "ENOENT"
    });
    const saved = {
      cli: process.execPath,
      model: join(root, "字幕模型.bin")
    };

    await writeFile(saved.model, "原有模型");
    await writeFile(file, JSON.stringify(saved));

    dialog.showOpenDialog = (_owner, options) => {
      assert.equal(options.defaultPath, original);
      assert.ok(options.properties.includes("openDirectory"));

      return {
        canceled: false,
        filePaths: [
          custom
        ]
      };
    };

    assert.equal(await prefs.directory(true), custom);
    assert.equal(await prefs.directory("default"), original);

    dialog.showOpenDialog = (_owner, options) => {
      assert.equal(options.defaultPath, custom);

      return {
        canceled: true,
        filePaths: []
      };
    };

    assert.equal(await prefs.directory(true), custom);
    const restarted = preferences({}, root, movies);

    assert.equal(await restarted.directory(false), custom);
    const preferred = t.mock.fn(() => {
      return restarted.directory(false);
    });

    const store = recordingStore(root, preferred);

    const first = await store.methods.begin(false);

    assert.equal(await restarted.directory("reset"), original);
    assert.equal(await prefs.directory(false), original);
    await store.methods.space();
    assert.equal(preferred.mock.callCount(), 1);
    await store.methods.chunk(first, "video", new Uint8Array([
      1
    ]));
    assert.deepEqual(await store.file(first, "video"), {
      path: join(custom, fileStem, "video.webm"),
      audioOnly: false
    });
    await store.methods.remove(first);
    await store.methods.space();
    assert.equal(preferred.mock.callCount(), 2);
    const second = await store.methods.begin(true);

    await store.methods.chunk(second, "video", new Uint8Array([
      2
    ]));
    assert.deepEqual(await store.file(second, "video"), {
      path: join(original, fileStem, "video.webm"),
      audioOnly: true
    });
    const raw = await readFile(file, "utf8");

    assert.deepEqual(JSON.parse(raw), {
      ...saved,
      directory: original
    });
    assert.deepEqual(await prefs.engine(), saved);
  });
});

test("目录变更按请求顺序生效，目录选择失败后仍可恢复默认值", async () => {
  await scratch(async root => {
    const prefs = preferences({}, root, root);

    const original = join(root, "DeskHub");

    const selected = join(root, "target");

    dialog.showOpenDialog = () => {
      return {
        canceled: false,
        filePaths: [
          selected
        ]
      };
    };

    assert.deepEqual(await Promise.all([
      prefs.directory(true),
      prefs.directory("reset"),
      prefs.directory(false)
    ]), [
      selected,
      original,
      original
    ]);

    dialog.showOpenDialog = () => {
      throw new Error("目录不可用");
    };

    await assert.rejects(prefs.directory(true), /目录不可用/u);
    assert.equal(await prefs.directory("reset"), original);
  });
});
