/**
 * 验证隐私遮挡的框选、来源绑定及异步配置合并。
 */
import {
  createElement
} from "react";

import {
  renderToStaticMarkup
} from "react-dom/server";

import assert from "node:assert/strict";
import test from "node:test";

import useOverlayDrag from "@/modules/screen-recorder/hooks/useOverlayDrag";
import config from "@/modules/screen-recorder/utils/setup/config";
import mergeSetup from "@/modules/screen-recorder/utils/setup/mergeSetup";
import presetOptions from "@/modules/screen-recorder/utils/setup/presetOptions";

const source = {
  id: "screen:1:0",
  width: 900,
  height: 540
};

const region = {
  x: 0.1,
  y: 0.2,
  width: 0.4,
  height: 0.4
};

const options = {
  ...config(),
  sourceId: source.id,
  mode: "region",
  region
};

/**
 * 通过真实的拖动处理函数在等比缩放后的选区中反向框选遮挡。
 * @param value 当前录制配置。
 * @param preview 来源缩略图的未裁剪尺寸，未载入时传入空值。
 * @returns 框选产生的配置补丁和界面提示。
 */
function draw(value, preview) {
  const result = {};

  let events;

  /**
   * 在 React 渲染期间取得 Hook 绑定的指针处理器。
   * @param props 捕获指针处理器的测试接口。
   * @param props.bind 注册模拟预览的指针处理器。
   * @param props.setup 录制设置与回调。
   * @returns 不输出页面元素。
   */
  function Harness({
    bind, setup
  }) {
    const {
      events
    } = useOverlayDrag(setup, true, preview);

    bind(events);

    return null;
  }

  renderToStaticMarkup(createElement(Harness, {
    setup: {
      value,
      change(patch) {
        result.patch = patch;
      },
      warn(text) {
        result.warning = text;
      }
    },
    bind(handlers) {
      events = handlers;
    }
  }));
  const element = {
    closest() {
      return null;
    },
    getBoundingClientRect() {
      return {
        x: 20,
        y: 30,
        width: 300,
        height: 180
      };
    },
    setPointerCapture(id) {
      assert.equal(id, 1);
    }
  };

  const pointer = {
    button: 0,
    pointerId: 1,
    isPrimary: true,
    currentTarget: element,
    target: element
  };

  events.onPointerDown({
    ...pointer,
    clientX: 245,
    clientY: 165
  });
  events.onPointerUp({
    ...pointer,
    clientX: 95,
    clientY: 75
  });

  return result;
}

test("遮挡位置相对裁剪区归一化，来源尺寸仍取自完整缩略图", () => {
  const {
    patch
  } = draw(options, source);

  assert.deepEqual(patch, {
    maskSource: source,
    masks: [
      {
        x: 0.25,
        y: 0.25,
        width: 0.5,
        height: 0.5
      }
    ]
  });
  const masked = mergeSetup(options, patch);

  const second = mergeSetup(masked, draw(masked, source).patch);

  assert.equal(second.masks.length, 2);
  assert.deepEqual(mergeSetup(second, {
    masks: second.masks.slice(0, -1)
  }), masked);
  assert.equal(mergeSetup(masked, {
    masks: []
  }).maskSource, undefined);
});

test("缩略图未载入、来源失配或尺寸变化时不提交遮挡", () => {
  for (const invalid of [
    undefined,
    {
      ...source,
      width: 0
    },
    {
      ...source,
      id: "screen:2:0"
    }
  ]) {
    const rejected = draw(options, invalid);

    assert.equal(rejected.patch, undefined);
    assert.match(rejected.warning, /预览图尚未就绪/u);
  }

  const masked = mergeSetup(options, draw(options, source).patch);

  const resized = draw(masked, {
    ...source,
    height: 500
  });

  assert.equal(resized.patch, undefined);
  assert.match(resized.warning, /预览尺寸已变化/u);
});

test("迟到的水印解码结果和预设切换不能覆盖新框选的遮挡", () => {
  const masked = mergeSetup(options, draw(options, source).patch);

  const updated = mergeSetup(masked, {
    watermarkImage: "data:image/png;base64,AA=="
  }, options);

  const hd = mergeSetup(updated, presetOptions("hd"));

  assert.equal(hd.fps, 60);
  assert.equal(hd.watermarkImage, updated.watermarkImage);
  assert.equal(hd.maskSource, source);
  assert.equal(hd.masks, masked.masks);
  assert.equal(hd.region, options.region);
});

test("切换来源、模式或重选区域时清除遮挡，旧框选回调不能恢复它", () => {
  const {
    patch
  } = draw(options, source);

  const masked = mergeSetup(options, patch);

  for (const update of [
    {
      sourceId: "screen:2:0"
    },
    {
      mode: "window"
    },
    {
      region: {
        ...region,
        x: 0
      }
    }
  ]) {
    const next = mergeSetup(masked, update);

    assert.deepEqual(next.masks, []);
    assert.equal(next.maskSource, undefined);
    assert.equal(next.region, update.region);
    assert.equal(mergeSetup(next, patch, masked), next);
  }
});
