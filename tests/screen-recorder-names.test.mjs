/**
 * 验证录制历史名称与磁盘命名分离，时间目录和导出使用相同的重名序号。
 */
import assert from "node:assert/strict";
import {
  readFile,
  readdir,
  rename,
  writeFile
} from "node:fs/promises";
import {
  registerHooks
} from "node:module";
import {
  join
} from "node:path";
import test from "node:test";

import beginEntry from "@/modules/screen-recorder/main/media/beginEntry";
import createIndex from "@/modules/screen-recorder/main/media/createIndex";
import startRecording from "@/modules/screen-recorder/main/media/startRecording";
import recordingStore from "@/modules/screen-recorder/main/media/recordingStore";
import scratch from "@/modules/screen-recorder/main/media/scratch";
import trackPath from "@/modules/screen-recorder/main/media/trackPath";
import suggestedFileName from "@/platform/files/suggestedFileName";

test("主窗重载时仍在等待目录的旧任务不能占用下一次录制", {
  timeout: 3000
}, async () => {
  await scratch(async dir => {
    const requested = Promise.withResolvers();

    const selected = Promise.withResolvers();

    let waiting = true;

    const store = recordingStore(join(dir, "index"), () => {
      if (!waiting) {
        return dir;
      }

      waiting = false;
      requested.resolve();

      return selected.promise;
    });

    const previous = store.methods.begin(false);

    await requested.promise;
    store.abandon();
    const next = await store.methods.begin(true);

    selected.resolve(dir);
    await assert.rejects(previous, {
      name: "AbortError"
    });
    await store.methods.remove(next);
    assert.deepEqual(await readdir(dir), [
      "index"
    ]);
  });
});

test("索引刚写完主窗就退出，只回收未交付的空录制和索引", async () => {
  await scratch(async dir => {
    const root = join(dir, "index");

    const active = new Map();

    const storage = createIndex(root, active);

    const pending = startRecording(root, () => {
      return dir;
    }, active, {
      ...storage,
      async save(entry) {
        await storage.save(entry);
        pending.abandon();
      }
    });

    await assert.rejects(pending.begin(false), {
      name: "AbortError"
    });
    assert.equal(active.size, 0);
    assert.deepEqual(await readdir(dir), [
      "index"
    ]);
    assert.deepEqual(await readdir(root), []);
  });
});

test("空录制收尾期间目录不可用，清理失败不影响下一次录制", async () => {
  await scratch(async dir => {
    const root = join(dir, "index");

    const store = recordingStore(root, () => {
      return dir;
    });

    const previous = await store.methods.begin(false);

    const entry = JSON.parse(await readFile(join(root, `${previous}.json`), "utf8"));

    await rename(join(dir, entry.fileStem), join(dir, "临时移走"));
    await assert.rejects(store.methods.remove(previous));
    const next = await store.methods.begin(true);

    assert.notEqual(next, previous);
    await store.methods.remove(next);
  });
});

test("录屏和仅录音均以开始时的本地年月日时分秒命名，同秒录制的素材目录相互独立", async t => {
  const now = new Date(2026, 0, 2, 3, 4, 5, 678).getTime();

  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now
  });
  await scratch(async dir => {
    const index = join(dir, "index");

    const [
      video,
      audio
    ] = await Promise.all([
      beginEntry(index, dir, false),
      beginEntry(index, dir, true)
    ]);

    assert.equal(video.created, now);
    assert.equal(video.name, "2026-01-02 03:04:05");
    assert.equal(audio.name, video.name);
    assert.notEqual(video.id, audio.id);
    const base = "2026-01-02-03-04-05";

    assert.deepEqual(new Set([
      video.fileStem,
      audio.fileStem
    ]), new Set([
      base,
      `${base}-2`
    ]));
    const third = await beginEntry(index, dir, false);

    assert.equal(third.fileStem, `${base}-3`);
    assert.equal(third.name, video.name);
    assert.deepEqual(new Set(await readdir(dir)), new Set([
      "index",
      base,
      `${base}-2`,
      `${base}-3`
    ]));
  });
});

/**
 * 写入已封装的测试轨道，可单独指定列表显示名称。
 * @param dir 测试素材目录。
 * @param name 显示名称，未提供时保留录制时间。
 * @param audioOnly 是否仅录音。
 * @returns 新建录制的内部编号。
 */
async function saveEntry(dir, name, audioOnly) {
  const index = join(dir, "index");

  const entry = await beginEntry(index, dir, audioOnly);

  entry.name = name ?? entry.name;
  entry.sealed = true;
  await writeFile(trackPath(dir, entry.fileStem, "video"), "原片");
  await writeFile(join(index, `${entry.id}.json`), JSON.stringify(entry));

  return entry.id;
}

test("历史和编辑沿用显示名称，读取轨道时不将显示名称作为磁盘路径", async () => {
  await scratch(async dir => {
    const index = join(dir, "index");

    const store = recordingStore(index, () => {
      return dir;
    });

    const name = "录屏 2026-12-31 15-06-13";

    const custom = "录屏 2026-12-31 15-06-13 讲解";

    const [
      video,
      audio,
      compact,
      formatted,
      draft
    ] = await Promise.all([
      saveEntry(dir, name, false),
      saveEntry(dir, "录音 2026-03-04 01-02-03", true),
      saveEntry(dir, "20261231153310", false),
      saveEntry(dir, "2026-12-31 15:33:10", true),
      saveEntry(dir, custom, false)
    ]);

    const items = await store.methods.history();

    const names = new Map(items.map(item => {
      return [
        item.id,
        item.name
      ];
    }));

    assert.equal(names.get(video), "2026-12-31 15:06:13");
    assert.equal(names.get(audio), "2026-03-04 01:02:03");
    assert.equal(names.get(compact), "2026-12-31 15:33:10");
    assert.equal(names.get(formatted), "2026-12-31 15:33:10");
    assert.equal(names.get(draft), custom);
    const recording = await store.get(video);

    const raw = await readFile(join(index, `${video}.json`), "utf8");

    assert.equal(recording.name, names.get(video));
    assert.equal(JSON.parse(raw).name, name);
    assert.equal(await readFile(trackPath(dir, recording.fileStem, "video"), "utf8"), "原片");
    assert.equal("directory" in recording, false);
    assert.equal("folderKey" in recording, false);
  });
});

test("文件名仅为指定的时间格式保留冒号，Windows 采用全角字符，其他名称仍清理路径", () => {
  const name = "2026-12-31 15:33:10.mp4";

  assert.equal(suggestedFileName(name, true, "win32"), "2026-12-31 15：33：10.mp4");
  assert.equal(suggestedFileName(name, true, "darwin"), name);
  assert.equal(suggestedFileName(name, true, "linux"), name);
  assert.equal(suggestedFileName(name, false, "darwin"), "2026-12-31 15_33_10.mp4");
  assert.equal(suggestedFileName(`../${name}`, true), "_2026-12-31 15_33_10.mp4");
  assert.equal(suggestedFileName("录制:讲解.mp3", true), "录制_讲解.mp3");
});

test("音视频导出保留同秒序号及所选扩展名，另存为取消时不覆盖原文件", async t => {
  t.mock.timers.enable({
    apis: [
      "Date"
    ],
    now: new Date(2027, 0, 2, 10, 30, 25).getTime()
  });
  const mock = "data:text/javascript,export const dialog = {}";

  const loader = registerHooks({
    resolve(specifier, context, next) {
      return specifier === "electron" ? {
        url: mock,
        shortCircuit: true
      } : next(specifier, context);
    }
  });

  t.after(() => {
    loader.deregister();
  });
  const {
    dialog
  } = await import(mock);

  const {
    default: exportMedia
  } = await import("@/modules/screen-recorder/main/media/exportMedia");

  await scratch(async dir => {
    const store = recordingStore(join(dir, "index"), () => {
      return dir;
    });

    const first = await saveEntry(dir, undefined, true);

    const id = await saveEntry(dir, undefined, false);

    const base = "2027-01-02-10-30-25";

    const stem = `${base}-2`;

    const history = await store.methods.history();

    assert.equal(history.length, 2);

    for (const record of history) {
      assert.equal(record.name, "2027-01-02 10:30:25");
      assert.equal(record.fileStem, record.id === id ? stem : base);
      assert.equal(record.urls.video, `desk-record://media/${record.id}/video`);
    }

    dialog.showSaveDialog = (_owner, options) => {
      assert.equal(options.defaultPath, join(dir, `${base}.mp3`));

      return {
        canceled: true
      };
    };

    assert.equal(await exportMedia({}, store, first, {
      format: "mp3"
    }), false);

    const expected = join(dir, `${stem}.mp4`);

    await writeFile(expected, "已有内容");

    dialog.showSaveDialog = (_owner, options) => {
      assert.equal(options.defaultPath, expected);

      return {
        canceled: true
      };
    };

    assert.equal(await exportMedia({}, store, id, {
      format: "mp4"
    }), false);
    assert.equal(await readFile(expected, "utf8"), "已有内容");

    const target = join(dir, `${stem}.webm`);

    dialog.showSaveDialog = (_owner, options) => {
      assert.equal(options.defaultPath, target);

      return {
        canceled: false,
        filePath: options.defaultPath
      };
    };

    assert.equal(await exportMedia({}, store, id, {
      format: "original"
    }), true);
    assert.equal(await readFile(target, "utf8"), "原片");
  });
});
