/**
 * 验证录制准备、字幕处理和磁盘空间保护。
 */
import assert from "node:assert/strict";
import test from "node:test";
import {
  setImmediate
} from "node:timers/promises";

import config from "@/modules/screen-recorder/utils/setup/config";
import live from "@/modules/screen-recorder/services/live";
import prepare from "@/modules/screen-recorder/services/prepare";
import spaceMonitor from "@/modules/screen-recorder/services/spaceMonitor";
import time from "@/modules/screen-recorder/utils/time";
import {
  filterTools
} from "@/shared/contracts/tools";

test("录屏可按用途搜索，预设不会共享遮挡和摄像头坐标", () => {
  for(const query of [
    "录屏",
    "录音",
    "字幕",
    "Screen Recorder"
  ]) {
    assert.ok(filterTools(query)[0].ids.includes("screen-recorder"));
  }

  const tutorial = config("tutorial");

  const meeting = config("meeting");

  const feedback = config("feedback");

  assert.equal(tutorial.system && tutorial.mic && tutorial.highlight && tutorial.auto, true);
  assert.equal(meeting.fps, 15);
  assert.equal(feedback.system || feedback.mic, false);
  assert.equal(config("hd").fps, 60);
  tutorial.cameraBox.width = 0.5;
  assert.notEqual(tutorial.cameraBox.width, meeting.cameraBox.width);
  assert.notEqual(tutorial.masks, feedback.masks);
  assert.equal(time(3661.5), "01:01:01");
});

test("缺失选区、空录音和过去的预约时间在申请采集设备前拦截", async () => {
  const {
    signal
  } = new AbortController();

  const ready = {
    ...config(),
    sourceId: "screen:1:0"
  };

  const run = patch => {
    return prepare({
      ...ready,
      ...patch
    }, "record", signal, assert.fail);
  };

  await assert.rejects(run({
    mode: "region"
  }), /区域/u);
  await assert.rejects(run({
    mode: "audio",
    system: false,
    mic: false
  }), /声音/u);
  await assert.rejects(run({
    schedule: "2020-03-05T01:20"
  }), /时间/u);
  await run({
    countdown: 0
  });
  await prepare(ready, "test", signal, assert.fail);
});

test("录前验证本地引擎，取消预约不继续等待", async t => {
  t.after(() => {
    delete globalThis.window;
  });
  const ctrl = new AbortController();

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        recorder: {
          engine: () => {
            return {
              model: "",
              cli: ""
            };
          }
        }
      }
    }
  });
  const ready = {
    ...config(),
    sourceId: "screen:1:0"
  };

  await assert.rejects(prepare({
    ...ready,
    live: true
  }, "record", ctrl.signal, assert.fail), /引擎/u);
  ctrl.abort();
  await prepare(ready, "record", ctrl.signal, assert.fail);
});

test("离线实时字幕合并采样，按原片时长保留最后不足一段的语音", async t => {
  t.after(() => {
    delete globalThis.window;
  });
  const batches = [];

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        recorder: {
          live: data => {
            batches.push(data.length);

            return "测试";
          }
        }
      }
    }
  });
  const client = live(assert.fail);

  client.pcm(new Float32Array(16_000));
  client.pcm(new Float32Array(32_000));
  client.pcm(new Float32Array(8000));
  const cues = await client.finish();

  assert.deepEqual(batches, [
    48_000,
    8000
  ]);
  assert.deepEqual(cues.map(({
    start, end
  }) => {
    return [
      start,
      end
    ];
  }), [
    [
      0,
      3
    ],
    [
      3,
      3.5
    ]
  ]);
  assert.equal(client.current(), "测试");
});

test("可用空间等于 10 GiB 时允许录制，低于下限时只自动停止一次", async t => {
  t.mock.timers.enable({
    apis: [
      "Date"
    ]
  });
  t.after(() => {
    delete globalThis.window;
  });
  const limit = 10 * 1024 ** 3;

  let free = limit;

  const warn = t.mock.fn();

  const end = t.mock.fn();

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        recorder: {
          space: async () => {
            return free;
          }
        }
      }
    }
  });
  const monitor = spaceMonitor(warn, end);

  await monitor.check();
  monitor.refresh();
  await setImmediate();
  assert.equal(end.mock.callCount(), 0);
  free = -1;
  t.mock.timers.tick(5000);
  monitor.refresh();
  await setImmediate();
  assert.equal(end.mock.callCount(), 0);
  assert.equal(warn.mock.callCount(), 0);
  free = limit - 1;
  t.mock.timers.tick(5000);
  monitor.refresh();
  await setImmediate();
  assert.equal(end.mock.callCount(), 1);
  assert.match(warn.mock.calls[0].arguments[0], /10 GiB.*自动停止/u);
  assert.equal(end.mock.calls[0].arguments[0], warn.mock.calls[0].arguments[0]);
  t.mock.timers.tick(5000);
  monitor.refresh();
  await setImmediate();
  assert.equal(end.mock.callCount(), 1);
  assert.equal(warn.mock.callCount(), 1);
});

test("低磁盘空间阻止新录制，旧录制的迟到查询不会停止下一次录制", async t => {
  t.after(() => {
    delete globalThis.window;
  });
  const pending = Promise.withResolvers();

  let count = 0;

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      deskHub: {
        recorder: {
          space: async () => {
            count++;

            return count === 1 ? 10 * 1024 ** 3 - 1 : pending.promise;
          }
        }
      }
    }
  });
  const monitor = spaceMonitor(assert.fail, assert.fail);

  await assert.rejects(monitor.check(), /磁盘空间.*10 GiB/u);
  monitor.refresh();
  monitor.stop();
  pending.resolve(1);
  await pending.promise;
  assert.equal(count, 2);
});
