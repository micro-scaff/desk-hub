/**
 * 验证录制合成、遮挡、分轨写入和设备释放。
 */
import assert from "node:assert/strict";
import test from "node:test";

import mixer from "@/modules/screen-recorder/recorder/mixer";
import geometry from "@/modules/screen-recorder/utils/geometry";
import encodeTracks from "@/modules/screen-recorder/recorder/encodeTracks";
import liveAudio from "@/modules/screen-recorder/recorder/liveAudio";
import composite from "@/modules/screen-recorder/recorder/composite";

function replaceGlobal(t, key, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, key);

  Object.defineProperty(globalThis, key, {
    configurable: true,
    value
  });
  t.after(() => {
    if (previous) {
      Object.defineProperty(globalThis, key, previous);
    } else {
      delete globalThis[key];
    }
  });
}

test("按真实视频像素进行区域裁剪，编码尺寸始终为偶数且不放大", () => {
  assert.deepEqual(geometry(3840, 2160, 720, {
    x: 0.25,
    y: 0.1,
    width: 0.5,
    height: 0.5
  }), {
    x: 960,
    y: 216,
    w: 1920,
    h: 1080,
    width: 1280,
    height: 720
  });
  assert.deepEqual(geometry(641, 481, 1080), {
    x: 0,
    y: 0,
    w: 641,
    h: 481,
    width: 640,
    height: 480
  });
  assert.equal(geometry(3840, 2160, 0).width, 3840);
  assert.throws(() => {
    geometry(1400, 1000, 0, {
      x: 1,
      y: 0,
      width: 0.4,
      height: 1
    });
  }, /区域为空/u);
});

function fakeEncoders(t, write, fail) {
  const instances = {};

  class Encoder extends EventTarget {
    static isTypeSupported() {
      return true;
    }

    state = "inactive";

    constructor(stream, options) {
      super();
      this.type = options.mimeType;
      instances[stream.name] = this;
    }

    start() {
      this.state = "recording";
    }

    pause() {
      this.state = "paused";
    }

    resume() {
      this.state = "recording";
    }

    send(...bytes) {
      this.ondataavailable({
        data: new Blob([
          new Uint8Array(bytes)
        ])
      });
    }

    stop() {
      this.state = "inactive";
      queueMicrotask(() => {
        this.send(99);
        this.onstop();
      });
    }
  }

  replaceGlobal(t, "MediaRecorder", Encoder);
  const streams = Object.fromEntries([
    "video",
    "mic",
    "system"
  ].map(name => {
    return [
      name,
      {
        name,
        getVideoTracks() {
          return name === "video" ? [
            {}
          ] : [];
        }
      }
    ];
  }));

  return {
    instances,
    session: encodeTracks(streams, 1_000_000, write, fail)
  };
}

test("三轨同步暂停恢复，分块按轨道顺序写入，停止等待最后一块落盘", async t => {
  const seen = {
    video: [],
    mic: [],
    system: []
  };

  const hold = Promise.withResolvers();

  const {
    instances, session
  } = fakeEncoders(t, async (name, bytes) => {
    if (bytes[0] === 1) {
      await hold.promise;
    }

    seen[name].push(...bytes);
  }, assert.fail);

  assert.match(instances.video.type, /video\/webm/u);
  assert.match(instances.system.type, /audio\/webm/u);
  session.start();
  instances.video.send();
  instances.video.send(1);
  instances.video.send(2);
  session.pause();

  for (const encoder of Object.values(instances)) {
    assert.equal(encoder.state, "paused");
  }

  session.resume();
  assert.equal(instances.mic.state, "recording");
  const stopped = session.stop();

  assert.equal(session.stop(), stopped);
  await new Promise(resolve => {
    setImmediate(resolve);
  });
  assert.deepEqual(seen, {
    video: [],
    mic: [
      99
    ],
    system: [
      99
    ]
  });
  hold.resolve();
  await stopped;
  assert.deepEqual(seen, {
    video: [
      1,
      2,
      99
    ],
    mic: [
      99
    ],
    system: [
      99
    ]
  });
});

test("未开始写盘的预览可直接释放，写盘异常只通知一次", async t => {
  const errors = [];

  const fail = error => {
    errors.push(error);
  };

  const preview = fakeEncoders(t, assert.fail, assert.fail);

  await preview.session.stop();
  const {
    session, instances
  } = fakeEncoders(t, async () => {
    throw new Error("磁盘空间不足");
  }, fail);

  session.start();
  instances.system.send(1);
  instances.video.send(2);
  await assert.rejects(session.stop(), /磁盘空间不足/u);
  assert.equal(errors.length, 1);
});

test("实时字幕单声道按 48k 到 16k 连续跨块抽取，拆除节点后不再回调", () => {
  const connect = () => {
    return undefined;
  };

  const node = {
    connect,
    disconnect: connect,
    frequency: {}
  };

  const accumulator = [];

  const close = liveAudio({
    createBiquadFilter: () => {
      return node;
    },
    createScriptProcessor: () => {
      return node;
    }
  }, node, samples => {
    accumulator.push(...samples);
  });

  for(let i = 0;i < 3;i++) {
    const block = Float32Array.from({
      length: 4096
    }, (_sample, j) => {
      return i * 4096 + j;
    });

    node.onaudioprocess({
      inputBuffer: {
        getChannelData: () => {
          return block;
        }
      }
    });
  }

  assert.equal(accumulator.length, 4096);
  assert.equal(accumulator[1366], 4098);
  assert.equal(accumulator.at(-1), 12_285);
  close();
  assert.equal(node.onaudioprocess, null);
});

test("合成器只提交完成遮挡的画面，采集尺寸变化时停止，缺失选区不回退全屏", t => {
  const log = [];

  const track = {
    requestFrame() {
      log.push("frame");
    },
    stop() {
      log.push("stop");
    }
  };

  const ctx = {
    save() {
      log.push("save");
    },
    restore() {
      log.push("restore");
    },
    drawImage(image) {
      log.push(image.kind);
    },
    fillRect(...rect) {
      log.push(rect);
    }
  };

  const canvas = {
    kind: "composed",
    getContext() {
      return ctx;
    },
    captureStream: assert.fail
  };

  const output = {
    getContext() {
      return {
        drawImage(image) {
          assert.equal(image, canvas);
          log.push("masked");
        }
      };
    },
    captureStream() {
      return {
        getVideoTracks: () => {
          return [
            track
          ];
        }
      };
    }
  };

  ctx.canvas = canvas;
  let created = 0;

  replaceGlobal(t, "document", {
    createElement: () => {
      return created++ % 2 === 0 ? canvas : output;
    }
  });
  replaceGlobal(t, "window", {
    setInterval,
    clearInterval
  });
  const source = Object.assign(new EventTarget(), {
    kind: "screen",
    videoWidth: 1000,
    videoHeight: 600,
    readyState: 4
  });

  const scene = {
    options: {
      mode: "screen",
      sourceId: "screen:1",
      maskSource: {
        id: "screen:1",
        width: 500,
        height: 300
      },
      height: 0,
      fps: 30,
      watermarkBox: {
        width: 0,
        height: 0
      },
      masks: [
        {
          x: 0.1001,
          y: 0.2001,
          width: 0.2,
          height: 0.3
        }
      ]
    }
  };

  const frame = () => {
    return {
      overlay: {
        width: 100,
        height: 100,
        kind: "overlay"
      }
    };
  };

  const active = composite(source, scene, frame, assert.fail);

  active.close();
  assert.deepEqual(log.slice(-5), [
    "restore",
    [
      100,
      120,
      201,
      181
    ],
    "masked",
    "frame",
    "stop"
  ]);
  assert.ok(log.includes("overlay"));

  const fail = t.mock.fn();

  const masked = composite(source, scene, frame, fail);

  scene.options.masks = [];
  const before = log.length;

  source.videoWidth = 2000;
  source.videoHeight = 1200;
  source.dispatchEvent(new Event("resize"));
  assert.deepEqual(log.slice(before), [
    "stop"
  ]);
  assert.match(fail.mock.calls[0].arguments[0].message, /隐私遮挡错位/u);
  masked.close();
  scene.options.mode = "region";
  assert.throws(() => {
    composite(source, scene, frame, assert.fail);
  }, /选择录制区域/u);
});

test("指定应用声音不可用时不改录其他应用，初始未启用的输入不获取设备", async t => {
  const release = () => {
    return undefined;
  };

  const node = () => {
    return {
      gain: {
        value: 1,
        setTargetAtTime: release
      },
      connect: release,
      disconnect: release,
      getFloatTimeDomainData: release
    };
  };

  const context = {
    createConstantSource: () => {
      return {
        ...node(),
        offset: {},
        start: release,
        stop: release
      };
    },
    createDynamicsCompressor: () => {
      return {
        ...node(),
        threshold: {},
        knee: {},
        ratio: {},
        attack: {},
        release: {}
      };
    },
    createMediaStreamDestination: () => {
      return {
        stream: {
          getTracks: () => {
            return [];
          }
        }
      };
    },
    createGain: node,
    createAnalyser: node,
    createMediaStreamSource: node
  };

  const quiet = {
    system: false,
    mic: false,
    systemVolume: 1,
    micVolume: 1,
    appAudio: true
  };

  replaceGlobal(t, "window", {
    setInterval,
    clearInterval
  });
  replaceGlobal(t, "navigator", {
    mediaDevices: {
      getDisplayMedia: assert.fail,
      getUserMedia: assert.fail
    }
  });
  const app = t.mock.fn(async () => {
    throw new Error("当前系统不支持");
  });

  const bus = mixer(context, {
    levels: release,
    warning: assert.fail,
    appStream: app
  }, quiet);

  try {
    await bus.update(quiet);
    assert.equal(app.mock.callCount(), 0);
    await assert.rejects(bus.update({
      ...quiet,
      system: true
    }), /当前系统不支持/u);
    assert.equal(app.mock.callCount(), 1);

    replaceGlobal(t, "MediaStream", class {});
    const hardware = Object.assign(new EventTarget(), {
      readyState: "live",
      enabled: true,
      stop: t.mock.fn()
    });

    app.mock.mockImplementation(async () => {
      return {
        getAudioTracks: () => {
          return [
            hardware
          ];
        },
        getVideoTracks: () => {
          return [];
        }
      };
    });
    await bus.update({
      ...quiet,
      system: true
    });
    await bus.update(quiet);
    assert.equal(hardware.stop.mock.callCount(), 1);
    await bus.update({
      ...quiet,
      system: true
    });
    assert.equal(app.mock.callCount(), 3);
  } finally {
    bus.close();
  }
});
