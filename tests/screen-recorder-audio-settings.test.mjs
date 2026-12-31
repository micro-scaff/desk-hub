import assert from "node:assert/strict";
import test from "node:test";

import devices from "@/modules/screen-recorder/services/audio/devices";
import probe from "@/modules/screen-recorder/services/audio/probe";
import speaker from "@/modules/screen-recorder/services/audio/speaker";
import mixOutput from "@/modules/screen-recorder/services/audio/mixOutput";

function replace(t, key, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, key);

  Object.defineProperty(globalThis, key, {
    configurable: true,
    value
  });
  t.after(() => {
    if (previous) {
      Object.defineProperty(globalThis, key, previous);
    } else {
      Reflect.deleteProperty(globalThis, key);
    }
  });
}

test("全局音频检测与录屏共享设备，保存只写入设备标识，忙时不允许切换", async t => {
  const changes = [];

  replace(t, "window", {
    deskHub: {
      async readData(id) {
        assert.equal(id, "screen-recorder");

        return {
          micId: "default",
          speakerId: "headphones"
        };
      },
      async writeData(id, patch) {
        assert.equal(id, "screen-recorder");
        changes.push(patch);
      }
    }
  });
  const start = Promise.withResolvers();

  const unbind = devices.subscribe(() => {
    start.resolve();
  });

  t.after(unbind);
  await start.promise;
  assert.equal(devices.snapshot().micId, "");
  assert.equal(devices.snapshot().speakerId, "headphones");
  const first = devices.choose({
    micId: "mic"
  });

  const second = devices.choose({
    speakerId: "usb"
  });

  await Promise.all([
    first,
    second
  ]);
  devices.session(true, false, true);
  await devices.choose({
    micId: "other"
  });
  assert.equal(devices.snapshot().micId, "mic");
  assert.equal(devices.snapshot().echo, false);
  assert.deepEqual(changes, [
    {
      micId: "mic",
      speakerId: "headphones"
    },
    {
      micId: "mic",
      speakerId: "usb"
    }
  ]);
});

test("试听和分轨编辑使用选定输出，断开时不将声音转到其他设备", async t => {
  const route = t.mock.fn();

  const audio = {
    sinkId: "usb",
    setSinkId: route
  };

  await speaker(audio, "usb");
  assert.equal(route.mock.callCount(), 0);
  const output = mixOutput(audio);

  await output.route("");
  assert.deepEqual(route.mock.calls[0].arguments, [
    ""
  ]);
  await assert.rejects(speaker({
    async setSinkId() {
      throw new Error("断开");
    }
  }, "missing"), /断开/u);
});

function stubProbe(t, level) {
  const calls = [];

  function input() {
    const track = {
      readyState: "live",
      stop() {
        track.readyState = "ended";
      }
    };

    return track;
  }

  const video = input();

  const audio = input();

  const release = t.mock.fn();

  const receive = Promise.withResolvers();

  replace(t, "window", {
    deskHub: {
      recorder: {
        async probe(id, begin) {
          calls.push([
            id,
            begin
          ]);
        }
      }
    }
  });
  replace(t, "navigator", {
    mediaDevices: {
      getDisplayMedia(options) {
        assert.equal(options.audio.echoCancellation, false);

        return receive.promise;
      }
    }
  });
  replace(t, "AudioContext", class {
    close = release;

    resume = t.mock.fn(async () => {
      return true;
    });

    createMediaStreamSource() {
      assert.equal(video.readyState, "ended");

      return {
        connect: t.mock.fn()
      };
    }

    createAnalyser() {
      return {
        fftSize: 128,
        getFloatTimeDomainData(data) {
          data.fill(level);
        }
      };
    }
  });
  const stream = {
    getVideoTracks: () => {
      return [
        video
      ];
    },
    getAudioTracks: () => {
      return [
        audio
      ];
    },
    getTracks: () => {
      return [
        video,
        audio
      ];
    }
  };

  return {
    calls,
    video,
    audio,
    release,
    receive,
    stream
  };
}

for (const level of [
  0,
  0.2
]) {
  test(`系统声音检测区分静音与信号并清理临时授权，输入幅度 ${level}`, async t => {
    const {
      calls, video, audio, release, receive, stream
    } = stubProbe(t, level);

    let time = 0;

    replace(t, "performance", {
      now: () => {
        return time;
      }
    });
    const ready = Promise.withResolvers();

    replace(t, "setInterval", tick => {
      ready.resolve(tick);
    });
    receive.resolve(stream);
    const result = probe(new AbortController().signal, t.mock.fn());

    const tick = await ready.promise;

    assert.equal(video.readyState, "ended");
    assert.equal(audio.readyState, "live");
    tick();
    tick();
    time = 5050;
    tick();
    assert.equal(await result, level > 0);
    assert.equal(release.mock.callCount(), 1);
    assert.equal(audio.readyState, "ended");
    assert.deepEqual(calls[1], [
      calls[0][0],
      false
    ]);
  });
}

test("系统声音授权等待中取消，迟到的音视频轨道全部关闭", async t => {
  const {
    video, audio, receive, stream
  } = stubProbe(t, 0);

  const controller = new AbortController();

  const result = probe(controller.signal, assert.fail);

  await new Promise(resolve => {
    setImmediate(resolve);
  });
  controller.abort();
  receive.resolve(stream);
  await assert.rejects(result, {
    name: "AbortError"
  });
  assert.equal(video.readyState, "ended");
  assert.equal(audio.readyState, "ended");
});

test("系统声音检测中断开输入设备，会报告失败并关闭音频上下文", async t => {
  const {
    audio, release, receive, stream
  } = stubProbe(t, 0.2);

  const ready = Promise.withResolvers();

  replace(t, "setInterval", tick => {
    ready.resolve(tick);
  });
  receive.resolve(stream);
  const result = probe(new AbortController().signal, t.mock.fn());

  const tick = await ready.promise;

  audio.readyState = "ended";
  tick();
  await assert.rejects(result, /断开/u);
  assert.equal(release.mock.callCount(), 1);
});
