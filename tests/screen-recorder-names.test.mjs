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

import beginEntry from "@/modules/screen-recorder/main/media/beginEntry";
import recordingStore from "@/modules/screen-recorder/main/media/recordingStore";
import scratch from "@/modules/screen-recorder/main/media/scratch";
import trackPath from "@/modules/screen-recorder/main/media/trackPath";
import suggestedFileName from "@/platform/files/suggestedFileName";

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
  });
});

async function saveEntry(dir, name, audioOnly) {
  const index = join(dir, "index");

  const entry = await beginEntry(index, dir, audioOnly);

  entry.name = name;
  entry.sealed = true;
  await writeFile(trackPath(dir, entry.id, "video"), "原片");
  await writeFile(join(index, `${entry.id}.json`), JSON.stringify(entry));

  return entry.id;
}

test("旧自动名称在历史、编辑与导出读取时统一转换，保留原索引、轨道与自定义名称", async () => {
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
    assert.equal(await readFile(trackPath(dir, video, "video"), "utf8"), "原片");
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

test("导出另存为使用录制名称和所选扩展名，取消不覆盖重名文件，原片可按建议名称保存", async t => {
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

    const id = await saveEntry(dir, "录屏 2026-12-31 15-06-13", false);

    const stem = process.platform === "win32" ? "2026-12-31 15：06：13" : "2026-12-31 15:06:13";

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
