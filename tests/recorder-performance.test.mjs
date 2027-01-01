/**
 * 验证录制时的帧调度，以及波形缓存的版本隔离和失败清理。
 */
import assert from "node:assert/strict";
import {
  mkdtemp,
  rm,
  writeFile,
  unlink
} from "node:fs/promises";
import {
  tmpdir
} from "node:os";
import {
  join
} from "node:path";
import test from "node:test";

import waveformCache from "@/modules/screen-recorder/main/media/waveformCache";
import frameClock from "@/modules/screen-recorder/recorder/frameClock";

test("隐藏录制仍按帧率运行，暂停且隐藏才停绘，显示和恢复立即补帧，销毁后不再唤醒", t => {
  t.mock.timers.enable({
    apis: [
      "setInterval"
    ]
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      setInterval,
      clearInterval
    }
  });
  t.after(() => {
    delete globalThis.window;
  });
  const stop = t.mock.fn();

  const tick = t.mock.fn();

  let visible;

  const clock = frameClock(20, tick, handler => {
    visible = handler;

    return stop;
  });

  visible(false);
  t.mock.timers.tick(100);
  assert.equal(tick.mock.callCount(), 2);
  clock.pause();
  t.mock.timers.tick(500);
  assert.equal(tick.mock.callCount(), 2);
  visible(true);
  assert.equal(tick.mock.callCount(), 3);
  t.mock.timers.tick(50);
  assert.equal(tick.mock.callCount(), 4);
  visible(false);
  assert.equal(clock.resume(), true);
  assert.equal(tick.mock.callCount(), 5);
  clock.pause();
  tick.mock.mockImplementationOnce(() => {
    clock.close();
  });
  assert.equal(clock.resume(), false);
  visible(true);
  clock.close();
  t.mock.timers.tick(500);
  assert.equal(tick.mock.callCount(), 6);
  assert.equal(stop.mock.callCount(), 1);
});

test("同一轨道并发分析只执行一次，时长或文件变化重新解析，错误不污染后续请求", async t => {
  const root = await mkdtemp(join(tmpdir(), "waveform-test-"));

  t.after(async () => {
    await rm(root, {
      force: true,
      recursive: true
    });
  });
  const path = join(root, "sample.webm");

  await writeFile(path, "a");
  const analyze = t.mock.fn(async () => {
    return [
      0.5
    ];
  });

  const read = waveformCache(analyze);

  const results = await Promise.all([
    read(path, 3),
    read(path, 3)
  ]);

  assert.deepEqual(results[0], results[1]);
  assert.equal(analyze.mock.callCount(), 1);
  await read(path, 4);
  await writeFile(path, "new");
  await read(path, 4);
  assert.equal(analyze.mock.callCount(), 3);
  analyze.mock.mockImplementationOnce(async () => {
    throw new Error("读取出错");
  });
  await assert.rejects(read(path, 8), /读取出错/u);
  await read(path, 8);
  assert.equal(analyze.mock.callCount(), 5);
  await unlink(path);
  await assert.rejects(read(path, 8), /ENOENT/u);
});
