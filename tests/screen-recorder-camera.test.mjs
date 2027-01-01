/**
 * 验证画中画采集协商、重复帧复用和摄像头释放。
 */
import assert from "node:assert/strict";
import test from "node:test";

import cameraFrames from "@/modules/screen-recorder/recorder/cameraFrames";
import drawCamera from "@/modules/screen-recorder/recorder/drawCamera";
import openCamera from "@/modules/screen-recorder/recorder/openCamera";
import scene from "@/modules/screen-recorder/recorder/scene";
import config from "@/modules/screen-recorder/utils/setup/config";

/**
 * 仅在当前测试中提供浏览器接口。
 * @param t 当前测试上下文。
 * @param name 全局变量名。
 * @param value 对应的模拟实现。
 * @returns {void} 无返回值。
 */
function replace(t, name, value) {
  const previous = Object.getOwnPropertyDescriptor(globalThis, name);

  Object.defineProperty(globalThis, name, {
    configurable: true,
    value
  });
  t.after(() => {
    if (previous) {
      Object.defineProperty(globalThis, name, previous);
    } else {
      delete globalThis[name];
    }
  });
}

/**
 * 创建可检查设备请求和约束协商结果的摄像头。
 * @param t 当前测试上下文。
 * @param fps 当前设备帧率。
 * @param max 设备上报的帧率上限。
 * @returns 视频流、设备轨道和请求记录。
 */
function device(t, fps, max) {
  const track = Object.assign(new EventTarget(), {
    readyState: "live",
    stop: t.mock.fn(),
    getSettings: () => {
      return {
        frameRate: fps
      };
    },
    getCapabilities: () => {
      return {
        frameRate: {
          max
        }
      };
    },
    applyConstraints: t.mock.fn(async () => {
      throw new Error("当前画幅不支持调整");
    })
  });

  const stream = {
    active: true,
    getVideoTracks: () => {
      return [
        track
      ];
    },
    getTracks: () => {
      return [
        track
      ];
    }
  };

  const getUserMedia = t.mock.fn(async () => {
    return stream;
  });

  replace(t, "navigator", {
    mediaDevices: {
      getUserMedia
    }
  });

  return {
    track,
    stream,
    getUserMedia
  };
}

test("依据实际输出、选区和画中画大小申请摄像头，低帧录制不超采，高帧以 30 帧为目标", async t => {
  const {
    getUserMedia, track
  } = device(t, 30, 60);

  const source = {
    videoWidth: 3840,
    videoHeight: 2160
  };

  const settings = {
    ...config(),
    camera: true,
    cameraId: "front"
  };

  await openCamera(settings, source);
  await openCamera({
    ...config("hd"),
    cameraId: "front",
    camera: true
  }, source);
  await openCamera({
    ...settings,
    height: 0,
    fps: 24,
    circle: false,
    cameraBox: {
      width: 0.4,
      height: 0.5
    }
  }, source);
  await openCamera({
    ...settings,
    mode: "region",
    region: {
      x: 0,
      y: 0,
      width: 0.25,
      height: 0.25
    },
    height: 0,
    fps: 15
  }, source);

  assert.deepEqual(getUserMedia.mock.calls.map(call => {
    const [
      {
        video
      }
    ] = call.arguments;

    assert.equal(video.deviceId.exact, "front");

    return [
      video.width.ideal,
      video.height.ideal,
      video.frameRate.ideal
    ].join("/");
  }), [
    "640/480/30",
    "1280/720/30",
    "1920/1080/24",
    "640/480/15"
  ]);
  assert.equal(track.applyConstraints.mock.callCount(), 0);
});

test("只在设备支持更高帧率时重新协商，失败后仍可使用原设备", async t => {
  const {
    stream, getUserMedia, track
  } = device(t, 15, 25);

  assert.equal(await openCamera(config()), stream);
  assert.equal(getUserMedia.mock.callCount(), 1);
  assert.equal(track.applyConstraints.mock.calls[0].arguments[0].frameRate.min, 25);
  assert.equal(track.stop.mock.callCount(), 0);
  const limited = device(t, 15, 15);

  assert.equal(await openCamera(config()), limited.stream);
  assert.equal(limited.track.applyConstraints.mock.callCount(), 0);
});

/**
 * 构建可统计视频采样与缓存绘制次数的画布。
 * @param t 当前测试上下文。
 * @returns 可供画中画使用的二维绘图替身。
 */
function context(t) {
  return {
    canvas: {
      width: 1920,
      height: 1080
    },
    save: t.mock.fn(),
    restore: t.mock.fn(),
    arc: t.mock.fn(),
    beginPath: t.mock.fn(),
    clip: t.mock.fn(),
    clearRect: t.mock.fn(),
    drawImage: t.mock.fn()
  };
}

test("画中画缓存只重裁新帧，后台回调停顿直接采样，断开时取消回调并释放设备", async t => {
  const {
    track
  } = device(t, 30, 30);

  const output = context(t);

  const cache = context(t);

  let now = 0;

  t.mock.method(performance, "now", () => {
    return now;
  });
  const camera = {
    readyState: 4,
    videoWidth: 640,
    videoHeight: 480,
    play: t.mock.fn(),
    requestVideoFrameCallback: t.mock.fn(() => {
      return 123;
    }),
    cancelVideoFrameCallback: t.mock.fn()
  };

  replace(t, "document", {
    createElement: tag => {
      return tag === "video" ? camera : {
        getContext: () => {
          return cache;
        }
      };
    }
  });
  replace(t, "window", {
    setTimeout,
    clearTimeout
  });
  replace(t, "MediaStream", class {});
  const options = {
    ...config("hd"),
    camera: true
  };

  const warning = t.mock.fn();

  const layers = scene(options, warning);

  await layers.update(options);
  assert.equal(layers.camera, camera);
  drawCamera(output, camera, options);
  assert.equal(output.drawImage.mock.calls[0].arguments[0], camera);
  camera.requestVideoFrameCallback.mock.calls[0].arguments[0]();
  drawCamera(output, camera, options);
  now += 16;
  drawCamera(output, camera, options);
  assert.equal(output.drawImage.mock.callCount(), 3);
  assert.equal(output.drawImage.mock.calls[2].arguments[0], cache.canvas);
  assert.equal(cache.drawImage.mock.callCount(), 1);
  assert.equal(cache.canvas.width, 346);
  assert.equal(cache.canvas.height, 346);
  now += 17;
  camera.requestVideoFrameCallback.mock.calls[1].arguments[0]();
  drawCamera(output, camera, options);
  assert.equal(cache.drawImage.mock.callCount(), 2);

  camera.getVideoPlaybackQuality = () => {
    return {
      totalVideoFrames: 3
    };
  };

  drawCamera(output, camera, options);
  drawCamera(output, camera, options);
  assert.equal(cache.drawImage.mock.callCount(), 3);
  now += 100;
  drawCamera(output, camera, options);
  assert.equal(output.drawImage.mock.calls.at(-1).arguments[0], camera);
  track.dispatchEvent(new Event("ended"));
  assert.equal(layers.camera, undefined);
  assert.equal(camera.srcObject, null);
  assert.equal(camera.cancelVideoFrameCallback.mock.callCount(), 1);
  assert.equal(cache.canvas.width, 0);
  assert.equal(warning.mock.callCount(), 1);
  camera.requestVideoFrameCallback.mock.calls[2].arguments[0]();
  assert.equal(camera.requestVideoFrameCallback.mock.callCount(), 3);
  layers.close();
  assert.equal(track.stop.mock.callCount(), 1);
});

test("缺少新帧回调时仍可直接绘制矩形摄像头", t => {
  const output = context(t);

  const camera = {
    readyState: 4,
    videoWidth: 1280,
    videoHeight: 720
  };

  const settings = {
    ...config(),
    circle: false
  };

  drawCamera(output, camera, settings);
  drawCamera(output, camera, settings);
  assert.equal(output.drawImage.mock.callCount(), 2);
  assert.equal(output.drawImage.mock.calls[0].arguments[0], camera);
  assert.equal(output.clip.mock.callCount(), 0);
  cameraFrames.release(camera);
});

test("帧订阅失败时持续直接采样，不重复创建画布", t => {
  const output = context(t);

  const camera = {
    readyState: 4,
    videoWidth: 1280,
    videoHeight: 720,
    requestVideoFrameCallback: t.mock.fn(() => {
      throw new Error("帧回调不可用");
    }),
    cancelVideoFrameCallback: assert.fail
  };

  const createElement = t.mock.fn(() => {
    return {
      getContext: () => {
        return context(t);
      }
    };
  });

  replace(t, "document", {
    createElement
  });
  drawCamera(output, camera, config());
  drawCamera(output, camera, config());
  assert.equal(output.drawImage.mock.callCount(), 2);
  assert.equal(createElement.mock.callCount(), 1);
  cameraFrames.release(camera);
});
