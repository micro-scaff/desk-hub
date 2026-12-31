import assert from "node:assert/strict";
import test from "node:test";

import checkMicrophone from "@/modules/screen-recorder/services/audio/checkMicrophone";
import deviceOptions from "@/modules/screen-recorder/utils/audio/deviceOptions";
import inputError from "@/modules/screen-recorder/utils/audio/inputError";
import playSample from "@/modules/screen-recorder/services/audio/playSample";
import readLevel from "@/modules/screen-recorder/utils/audio/readLevel";
import testTone from "@/modules/screen-recorder/utils/audio/testTone";

function replaceGlobal(t, name, value) {
  const old = Object.getOwnPropertyDescriptor(globalThis, name);

  Object.defineProperty(globalThis, name, {
    configurable: true,
    value
  });
  t.after(() => {
    if (old) {
      Object.defineProperty(globalThis, name, old);
    } else {
      Reflect.deleteProperty(globalThis, name);
    }
  });
}

test("检测设备列表按类型筛选，默认项与物理设备去重，已断开的选中项不能误切回默认设备", () => {
  const devices = [
    "",
    "default",
    "a",
    "b",
    "b"
  ].map(deviceId => {
    return {
      deviceId,
      kind: "audioinput",
      label: deviceId === "a" ? "USB 麦克风" : ""
    };
  });

  devices.push({
    deviceId: "b",
    kind: "audiooutput",
    label: "耳机"
  });

  const options = deviceOptions(devices, "audioinput", "gone", "麦克风");

  assert.deepEqual(options.map(device => {
    return device.label;
  }), [
    "默认设备",
    "USB 麦克风",
    "麦克风 2",
    "设备不可用"
  ]);
  assert.equal(options.at(-1).disabled, true);
  const output = deviceOptions(devices, "audiooutput", "default", "扬声器");

  assert.equal(output.length, 2);
  assert.equal(output[0].value, "default");
  assert.equal(output[1].label, "耳机");
});

test("检测电平使用均方根，不把静音和负幅值误判为无效读数", () => {
  const samples = new Float32Array(32);

  function level(value) {
    return readLevel({
      getFloatTimeDomainData(array) {
        array.fill(value);
      }
    }, samples);
  }

  assert.equal(level(0), 0);
  assert.equal(level(-1), 1);
  assert.equal(level(1.5), 1);
  assert.ok(Math.abs(level(-0.1) - 2 / 3) < 0.001);
});

test("停止后才获麦克风授权也要立即释放设备，拒绝授权和断开分别提示", async t => {
  const request = Promise.withResolvers();

  const stop = t.mock.fn();

  const control = new AbortController();

  replaceGlobal(t, "navigator", {
    mediaDevices: {
      getUserMedia(options) {
        assert.equal(options.audio.deviceId.exact, "mic");
        assert.equal(options.video, undefined);

        return request.promise;
      }
    }
  });
  const check = checkMicrophone({
    micId: "mic"
  }, control.signal, assert.fail);

  control.abort();
  request.resolve({
    getTracks: () => {
      return [
        {
          stop
        }
      ];
    }
  });
  await assert.rejects(check, {
    name: "AbortError"
  });
  assert.equal(stop.mock.callCount(), 1);
  assert.equal(inputError(new DOMException("", "NotAllowedError")), "audioCheckPermission");
  assert.equal(inputError(new DOMException("", "NotFoundError")), "audioCheckNoMic");
});

test("语音试录仅保留五秒，期间更新电平并在返回片段前关闭音频上下文和输入", async t => {
  t.mock.timers.enable({
    apis: [
      "setTimeout",
      "setInterval"
    ]
  });
  const stop = t.mock.fn();

  const close = t.mock.fn();

  const started = Promise.withResolvers();

  const stream = {
    active: true,
    getTracks: () => {
      return [
        {
          stop
        }
      ];
    }
  };

  replaceGlobal(t, "navigator", {
    mediaDevices: {
      getUserMedia: async () => {
        return stream;
      }
    }
  });
  replaceGlobal(t, "AudioContext", class {
    close = close;

    resume = t.mock.fn();

    createMediaStreamSource() {
      return {
        connect: t.mock.fn()
      };
    }

    createAnalyser() {
      return {
        getFloatTimeDomainData(buffer) {
          buffer.fill(0.2);
        }
      };
    }
  });
  replaceGlobal(t, "MediaRecorder", class extends EventTarget {
    state = "inactive";

    start() {
      this.state = "recording";
      started.resolve();
    }

    stop() {
      this.state = "inactive";
      this.ondataavailable({
        data: new Blob([
          "test"
        ])
      });
      this.onstop();
    }
  });
  const levels = [];

  const check = checkMicrophone({
    micId: ""
  }, new AbortController().signal, level => {
    levels.push(level);
  });

  await started.promise;
  t.mock.timers.tick(4999);
  assert.equal(stop.mock.callCount(), 0);
  assert.ok(levels.at(-1) > 0.5);
  t.mock.timers.tick(1);
  const sample = await check;

  assert.equal(sample.size, 4);
  assert.equal(stop.mock.callCount(), 1);
  assert.equal(close.mock.callCount(), 1);
});

test("扬声器试音指定输出后才播放，可停止并回收临时地址，选中设备不可用时绝不回退播放", async t => {
  const sample = testTone();

  const bytes = Buffer.from(await sample.arrayBuffer());

  assert.equal(bytes.subarray(0, 4).toString(), "RIFF");
  assert.equal(bytes.readUInt32LE(40), bytes.length - 44);
  assert.equal(bytes.readUInt32LE(24), 24_000);

  const control = new AbortController();

  const played = Promise.withResolvers();

  const pause = t.mock.fn();

  const revoke = t.mock.method(URL, "revokeObjectURL");

  const events = [];

  replaceGlobal(t, "Audio", class extends EventTarget {
    pause = pause;

    removeAttribute = t.mock.fn();

    load = t.mock.fn();

    async setSinkId(sink) {
      events.push(sink);

      if (sink === "missing") {
        throw new Error("设备不可用");
      }
    }

    async play() {
      events.push("play");
      played.resolve();
    }
  });

  const playback = playSample(sample, "usb", control.signal);

  await played.promise;
  control.abort();
  await assert.rejects(playback, {
    name: "AbortError"
  });
  assert.equal(pause.mock.callCount(), 1);
  assert.equal(revoke.mock.callCount(), 1);
  await assert.rejects(playSample(sample, "missing", new AbortController().signal), /设备不可用/u);
  assert.deepEqual(events, [
    "usb",
    "play",
    "missing"
  ]);
});
