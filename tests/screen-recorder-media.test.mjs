/**
 * 验证录制分轨的目录约束、回放、恢复、导出和离线字幕。
 */
import sharp from "sharp";

import {
  strict as assert
} from "node:assert";
import {
  execFileSync
} from "node:child_process";
import {
  randomUUID
} from "node:crypto";
import {
  readFile,
  stat,
  writeFile
} from "node:fs/promises";
import {
  dirname,
  join
} from "node:path";
import test from "node:test";

import waveform from "@/modules/screen-recorder/main/media/waveform";
import clipFilter from "@/modules/screen-recorder/main/media/clipFilter";
import encode from "@/modules/screen-recorder/main/media/encode";
import findProgram from "@/modules/screen-recorder/main/media/findProgram";
import parseRange from "@/modules/screen-recorder/main/media/parseRange";
import recordingStore from "@/modules/screen-recorder/main/media/recordingStore";
import registerPlayback from "@/modules/screen-recorder/main/media/registerPlayback";
import scratch from "@/modules/screen-recorder/main/media/scratch";
import silences from "@/modules/screen-recorder/main/media/silences";
import speech from "@/modules/screen-recorder/main/media/speech";
import trackPath from "@/modules/screen-recorder/main/media/trackPath";

const ffmpeg = findProgram("ffmpeg");

const ffprobe = ffmpeg.replace(/ffmpeg(?=\.exe$|$)/u, "ffprobe");

test("录制预览只允许指定轨道，兼容开放范围、尾段与越界请求", async () => {
  await scratch(async dir => {
    const id = randomUUID();

    const fileStem = "2027-01-02-10-30-25";

    assert.equal(trackPath(dir, fileStem, "mic"), join(dir, fileStem, "mic.webm"));
    assert.throws(() => {
      return trackPath(dir, `../${fileStem}`, "mic");
    }, /无效/u);
    assert.throws(() => {
      return trackPath(dir, fileStem, "../../test");
    }, /无效/u);
    assert.deepEqual(parseRange(10, "bytes=1-"), {
      start: 1,
      end: 9
    });
    assert.deepEqual(parseRange(10, "bytes=-4"), {
      start: 6,
      end: 9
    });
    assert.equal(parseRange(10, "bytes=10-"), undefined);
    assert.equal(parseRange(10, "bytes=2-1"), undefined);
    const path = join(dir, "mock.webm");

    await writeFile(path, "0123456789");
    let handle;

    registerPlayback({
      handle(_scheme, handler) {
        handle = handler;
      }
    }, () => {
      return {
        path,
        audioOnly: true
      };
    });
    const url = `desk-record://media/${id}/video`;

    const response = await handle(new Request(url, {
      headers: {
        Range: "bytes=3-6"
      }
    }));

    assert.equal(response.status, 206);
    assert.equal(response.headers.get("content-range"), "bytes 3-6/10");
    assert.equal(response.headers.get("content-type"), "audio/webm");
    assert.equal(await response.text(), "3456");
    const rejected = await handle(new Request(`${url}/extra`));

    assert.equal(rejected.status, 404);
  });
});

test("剪辑时间限制与录制索引保护", async () => {
  assert.throws(() => {
    return clipFilter([
      {
        start: 0,
        end: 1
      },
      {
        start: 0.8,
        end: 1.2
      }
    ], false);
  }, /异常/u);
  assert.throws(() => {
    return clipFilter([], false);
  }, /保留/u);
  assert.throws(() => {
    return clipFilter([
      {
        start: 0,
        end: Infinity
      }
    ], true);
  }, /异常/u);
  await scratch(async dir => {
    const {
      methods, file
    } = recordingStore(join(dir, "index"), () => {
      return dir;
    });

    const id = await methods.begin(false);

    await assert.rejects(methods.begin(true), /停止/u);
    await assert.rejects(methods.chunk(id, "../video", new Uint8Array([
      1
    ])), /无效/u);
    await methods.chunk(id, "video", new Uint8Array([
      3
    ]));
    assert.deepEqual(await methods.history(), []);
    const {
      path
    } = await file(id, "video");

    const extra = join(dirname(path), "notes.txt");

    await writeFile(extra, "保留内容");
    await methods.remove(id);
    await assert.rejects(stat(path), {
      code: "ENOENT"
    });
    assert.equal(await readFile(extra, "utf8"), "保留内容");
    await assert.rejects(methods.chunk(id, "video", new Uint8Array([
      4
    ])), /无效/u);
  });
});

function source(dir) {
  const file = join(dir, "source.webm");

  execFileSync(ffmpeg, [
    "-v",
    "error",
    "-f",
    "lavfi",
    "-i",
    "color=c=blue:size=160x90:r=20:d=3",
    "-f",
    "lavfi",
    "-i",
    "sine=frequency=440:duration=3",
    "-af",
    "volume=0:enable='between(t,0.5,2.5)'",
    "-c:v",
    "libvpx",
    "-c:a",
    "libopus",
    file
  ]);

  return file;
}

test("流式写盘、崩溃恢复、草稿保存、静音检测与分轨导出", {
  skip: !ffmpeg
}, async () => {
  await scratch(async dir => {
    const input = source(dir);

    const peaks = await waveform(input, 3);

    assert.equal(peaks.length, 1000);
    assert.ok(peaks[33] > 0.07);
    assert.ok(peaks[400] < 0.02);

    const data = await readFile(input);

    const index = join(dir, "index");

    const store = recordingStore(index, () => {
      return dir;
    });

    const id = await store.methods.begin(false);

    const split = Math.floor(data.length / 2);

    await Promise.all([
      store.methods.chunk(id, "video", data.subarray(0, split)),
      store.methods.chunk(id, "video", data.subarray(split)),
      store.methods.chunk(id, "system", data),
      store.methods.chunk(id, "mic", data)
    ]);
    const {
      methods
    } = recordingStore(index, () => {
      return dir;
    });

    const [
      item
    ] = await methods.history();

    assert.ok(item.recovered);
    assert.ok(Math.abs(item.duration - 3) < 0.12);
    assert.equal(item.urls.mic, `desk-record://media/${id}/mic`);
    const [
      gap
    ] = await silences(input, 1);

    assert.ok(gap.start > 0.5 && gap.start < 0.8 && gap.end > 2.2 && gap.end < 2.5);
    const draft = {
      ranges: [
        {
          start: 0.2,
          end: 1.2
        },
        {
          start: 2,
          end: 2.5
        }
      ],
      cues: [
        {
          start: 0.1,
          end: 1,
          text: "测试字幕"
        }
      ],
      systemVolume: 0.3,
      micVolume: 0.4,
      originalMix: false
    };

    await methods.saveDraft(id, draft);
    const [
      saved
    ] = await methods.history();

    assert.deepEqual(saved.draft, draft);

    const paint = async (path, text, _style, width, height) => {
      await sharp({
        create: {
          width,
          height,
          channels: 4,
          background: {
            r: 255,
            g: 0,
            b: 0,
            alpha: text ? 1 : 0
          }
        }
      }).png().toFile(path);
    };

    async function check(format) {
      const out = join(dir, `test.${format}`);

      await encode({
        video: input,
        mic: input,
        system: input
      }, out, {
        format,
        burn: true,
        draft
      }, false, paint);
      const file = await stat(out);

      assert.ok(file.size > 40);

      try {
        const duration = execFileSync(ffprobe, [
          "-v",
          "error",
          "-show_entries",
          "format=duration",
          "-of",
          "csv=p=0",
          out
        ], {
          encoding: "utf8"
        });

        const seconds = Number(duration.trim());

        assert.ok(Math.abs(seconds - 1.5) < 0.15, `${format} 时长 ${duration}`);
      } catch (error) {
        if (error.code !== "ENOENT") {
          throw error;
        }
      }
    }

    await check("mp4");
    await check("gif");
    await check("webm");
    await check("mp3");
    await check("wav");
    const original = join(dir, "same.webm");

    await encode({
      video: input
    }, original, {
      format: "original"
    });
    assert.deepEqual(await readFile(original), data);
    await methods.remove(id);
    const audio = await methods.begin(true);

    await methods.chunk(audio, "video", data);
    const finished = await methods.finish(audio, 3, [], 0.4, 0.7);

    assert.equal(finished.recovered, false);
    assert.equal(finished.micVolume, 0.7);
    assert.equal(finished.systemVolume, 0.4);
    assert.ok(finished.audioOnly);
    await methods.remove(audio);
    assert.deepEqual(await methods.history(), []);
  });
});

const cli = findProgram("whisper-cli");

const model = process.env.DESKHUB_WHISPER_MODEL;

const sample = process.env.DESKHUB_TEST_SPEECH;

test("本地模型离线识别整段音频和实时采样", {
  skip: !cli || !sample || !model || !ffmpeg
}, async () => {
  const pcm = execFileSync(ffmpeg, [
    "-loglevel",
    "error",
    "-i",
    sample,
    "-f",
    "f32le",
    "-ac",
    "1",
    "-ar",
    "16000",
    "pipe:1"
  ]);

  const stream = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);

  const whole = await speech({
    cli,
    model
  }, sample);

  const live = await speech({
    cli,
    model
  }, stream);

  assert.ok(whole.length > 0 && live.length > 0);
  assert.ok(live.every(({
    start, end, text
  }) => {
    return end > start && text.length > 0;
  }));
});
