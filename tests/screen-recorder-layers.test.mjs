/**
 * 验证录制窗口接收笔迹、组合图层以及遮挡范围换算。
 */
import assert from "node:assert/strict";
import {
  EventEmitter
} from "node:events";
import test from "node:test";

import relayDraft from "@/modules/screen-recorder/main/relayDraft";
import maskRects from "@/modules/screen-recorder/recorder/maskRects";
import videoArea from "@/modules/screen-recorder/recorder/videoArea";
import annotationLayers from "@/modules/screen-recorder/services/annotationLayers";
import geometry from "@/modules/screen-recorder/utils/geometry";

/**
 * 模拟桥接返回的只读点列，测试接收端不修改原始数据。
 * @param xs 归一化横坐标。
 * @returns 可用于草稿或提交的笔迹。
 */
function pen(...xs) {
  return {
    tool: "pen",
    color: "#ff0000",
    points: Object.freeze(xs.map(x => {
      return {
        x,
        y: 0.5
      };
    }))
  };
}

test("画笔增量在松手前可见，连续点不重复，提交与清空不遗留草稿", t => {
  const createElement = t.mock.fn(() => {
    const ctx = {
      clearRect: t.mock.fn(),
      beginPath: t.mock.fn(),
      moveTo: t.mock.fn(),
      lineTo: t.mock.fn(),
      stroke: t.mock.fn()
    };

    return {
      ctx,
      getContext() {
        return ctx;
      }
    };
  });

  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      createElement
    }
  });
  t.after(() => {
    delete globalThis.document;
  });
  const layers = annotationLayers();

  assert.deepEqual(layers.frame(500, 800), {});
  assert.equal(createElement.mock.callCount(), 0);
  layers.update(pen(0, 0.1));
  layers.update(pen(0.1, 0.2));
  const first = layers.frame(500, 800);

  assert.equal(first.overlay, undefined);
  assert.equal(first.draft.ctx.lineTo.mock.callCount(), 2);
  assert.deepEqual(first.draft.ctx.lineTo.mock.calls[1].arguments, [
    100,
    400
  ]);
  layers.update(pen(0.2, 0.3));
  layers.frame(500, 800);
  assert.equal(first.draft.ctx.lineTo.mock.callCount(), 3);
  assert.equal(first.draft.ctx.clearRect.mock.callCount(), 1);
  layers.commit([
    pen(0, 0.1, 0.2, 0.3, 0.4)
  ]);
  const saved = layers.frame(500, 800);

  assert.equal(saved.draft, undefined);
  assert.equal(saved.overlay.ctx.lineTo.mock.callCount(), 4);
  layers.update(pen(0.1, 0.3));
  layers.frame(500, 800);
  layers.update();
  assert.equal(layers.frame(500, 800).draft, undefined);
  assert.equal(saved.overlay.ctx.stroke.mock.callCount(), 1);
  layers.frame(300, 400);
  assert.equal(saved.overlay.ctx.stroke.mock.callCount(), 2);
  layers.commit([]);
  assert.deepEqual(layers.frame(500, 800), {});
});

/**
 * 模拟 Electron 窗口及 IPC 使用的 Node 事件接口。
 * @returns 支持多参数事件和一次性监听的通道。
 */
function channel() {
  // eslint-disable-next-line unicorn/prefer-event-target -- Electron 的 on、once 和 emit 需要 Node 事件语义。
  return new EventEmitter();
}

test("只有当前标注窗口的主页面能转发草稿，关闭后清除未完成笔迹", t => {
  const overlay = channel();

  const ipc = channel();

  const senderFrame = {};

  overlay.webContents = Object.assign(channel(), {
    ipc,
    mainFrame: senderFrame
  });
  const send = t.mock.fn();

  let active = true;

  relayDraft(overlay, {
    isDestroyed: () => {
      return false;
    },
    webContents: {
      send
    }
  }, () => {
    return active;
  });
  const mark = pen(0.2, 0.4);

  ipc.emit("recorder:draft", {}, mark);
  ipc.emit("recorder:draft", {
    senderFrame
  }, mark);
  overlay.emit("closed");
  active = false;
  ipc.emit("recorder:draft", {
    senderFrame
  }, mark);
  assert.equal(send.mock.callCount(), 2);
  assert.deepEqual(send.mock.calls[0].arguments, [
    "recorder:draft",
    mark
  ]);
  assert.deepEqual(send.mock.calls[1].arguments, [
    "recorder:draft",
    undefined
  ]);
});

test("全屏、窗口、非整数选区按实际内容区域遮挡，来源和比例失配时阻止录制", () => {
  const source = {
    id: "screen:1",
    width: 900,
    height: 506
  };

  const video = {
    videoWidth: 1920,
    videoHeight: 1080
  };

  const box = {
    x: 0.25,
    y: 0.25,
    width: 0.5,
    height: 0.5
  };

  const settings = {
    sourceId: source.id,
    maskSource: source,
    masks: [
      box
    ]
  };

  const crop = geometry(1920, 1080, 720);

  const area = videoArea(crop, {
    width: 1280,
    height: 800
  });

  for (const mode of [
    "window",
    "screen"
  ]) {
    assert.deepEqual(maskRects({
      ...settings,
      mode
    }, video, crop, area), [
      {
        x: 320,
        y: 220,
        width: 640,
        height: 360
      }
    ]);
  }

  const region = {
    x: 0.1001,
    y: 0.1001,
    width: 0.5,
    height: 0.5
  };

  const cropped = geometry(1920, 1080, 0, region);

  const [
    mask
  ] = maskRects({
    ...settings,
    region,
    mode: "region"
  }, video, cropped, videoArea(cropped, cropped));

  assert.ok(mask.x <= 239 && mask.y <= 134);
  assert.ok(mask.x + mask.width >= 718 && mask.y + mask.height >= 403);

  for (const patch of [
    {
      sourceId: "screen:2"
    },
    {
      maskSource: undefined
    },
    {
      maskSource: {
        ...source,
        height: 620
      }
    },
    {
      masks: [
        {
          ...box,
          x: NaN
        }
      ]
    }
  ]) {
    assert.throws(() => {
      maskRects({
        ...settings,
        ...patch
      }, video, crop, area);
    }, /不匹配/u);
  }
});
