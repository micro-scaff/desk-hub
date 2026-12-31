import assert from "node:assert/strict";
import test from "node:test";

import config from "@/modules/screen-recorder/utils/setup/config";
import presetOptions from "@/modules/screen-recorder/utils/setup/presetOptions";
import summarize from "@/modules/screen-recorder/utils/setup/summarize";

test("右侧分组使用当前设置生成摘要，预约优先于倒计时", () => {
  const defaults = config();

  assert.equal(summarize(defaults).caption, "已关闭");
  assert.equal(summarize(defaults).timer, "倒计时 3 秒");
  const options = {
    ...defaults,
    live: true,
    countdown: 0,
    camera: true,
    watermarkTime: true,
    watermark: "演示",
    duration: 20
  };

  const status = summarize(options);

  assert.equal(status.effects, "摄像头 · 水印");
  assert.equal(status.caption, "实时字幕");
  assert.equal(status.timer, "立即开始 · 20 分钟");
  assert.equal(summarize({
    ...options,
    schedule: "2030-01-01T10:30"
  }).timer, "2030-01-01 10:30 · 20 分钟");
});

test("切换录制预设保留选区、隐私遮挡、水印、音量和定时参数", () => {
  const user = {
    mode: "region",
    sourceId: "screen:2:0",
    region: {
      x: 0.2,
      y: 0.2,
      width: 0.6,
      height: 0.7
    },
    masks: [
      {
        x: 0.1,
        y: 0.2,
        width: 0.3,
        height: 0.3
      }
    ],
    micId: "headset",
    micVolume: 0.43,
    systemVolume: 0.61,
    camera: true,
    watermark: "水印",
    duration: 30,
    schedule: "2030-01-01T10:30"
  };

  const next = {
    ...config(),
    ...user,
    live: true,
    burnLive: true,
    ...presetOptions("tutorial")
  };

  for (const [
    key,
    value
  ] of Object.entries(user)) {
    assert.deepEqual(next[key], value);
  }

  assert.equal(next.auto && next.duck && next.mic && next.highlight, true);
  assert.equal(next.burnLive, false);
  assert.match(summarize(next).caption, /录后生成/u);
  assert.match(summarize(next).audioOptions, /压低/u);
  assert.deepEqual(presetOptions("custom"), {
    preset: "custom"
  });
});
