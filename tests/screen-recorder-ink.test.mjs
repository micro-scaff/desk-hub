/**
 * 验证录屏标注按帧同步、临时图层回收和文字排版。
 */
import assert from "node:assert/strict";
import test from "node:test";

import inkStroke from "@/modules/screen-recorder/components/Controls/inkStroke";
import paint from "@/modules/screen-recorder/utils/paint";

/**
 * 模拟透明画布，记录绘制和清空操作。
 * @param t 当前测试上下文。
 * @param width 画布宽度。
 * @param height 画布高度。
 * @returns 带绘制调用记录的画布。
 */
function canvas(t, width = 1000, height = 620) {
  const context = {};

  for (const key of [
    "clearRect",
    "fillText",
    "scale",
    "beginPath",
    "moveTo",
    "lineTo",
    "stroke",
    "strokeRect",
    "setLineDash"
  ]) {
    context[key] = t.mock.fn();
  }

  return {
    width,
    height,
    style: {},
    getBoundingClientRect() {
      return {
        width,
        height
      };
    },
    getContext() {
      return context;
    },
    context
  };
}

/**
 * 按测试步骤手动驱动一次绘制回调，不依赖真实刷新率。
 * @param t 当前测试上下文。
 * @returns 当前等待的回调集合和推进一帧的方法。
 */
function animation(t) {
  const frames = new Map();

  let id = 0;

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      devicePixelRatio: 1,
      requestAnimationFrame(callback) {
        frames.set(++id, callback);

        return id;
      },
      cancelAnimationFrame(value) {
        frames.delete(value);
      }
    }
  });
  t.after(() => {
    delete globalThis.window;
  });

  return {
    frames,
    tick() {
      const tasks = [
        ...frames.values()
      ];

      frames.clear();

      for (const task of tasks) {
        task();
      }
    }
  };
}

const points = Array.from({
  length: 7
}, (_value, index) => {
  return {
    x: index / 10,
    y: index / 10
  };
});

/**
 * 新建只有起点的标注。
 * @param tool 录屏工具类型。
 * @returns 当前工具对应的初始标注。
 */
function start(tool) {
  return {
    tool,
    color: "#fb394c",
    text: "",
    points: [
      points[0]
    ]
  };
}

test("拖动时按帧发送增量并共享端点，松手取消末帧但保留完整轨迹", t => {
  const {
    frames, tick
  } = animation(t);

  const sync = t.mock.fn();

  const base = canvas(t);

  const layer = canvas(t);

  const stroke = inkStroke(base, layer, start("pen"), 1, sync);

  stroke.move(points[1]);
  stroke.move(points[2]);
  assert.equal(frames.size, 1);
  tick();
  assert.deepEqual(sync.mock.calls[0].arguments[0].points, points.slice(0, 3));
  stroke.move(points[3]);
  stroke.move(points[4]);
  tick();
  assert.deepEqual(sync.mock.calls[1].arguments[0].points, points.slice(2, 5));
  assert.equal(layer.context.lineTo.mock.callCount(), 4);
  assert.equal(base.context.clearRect.mock.callCount(), 0);
  stroke.move(points[5]);
  const mark = stroke.finish(points[6]);

  assert.deepEqual(mark.points, points);
  assert.equal(frames.size, 0);
  assert.equal(sync.mock.callCount(), 2);
  assert.equal(layer.width, 0);
});

test("箭头和矩形仅更换终点，取消后不会再发送旧草稿", t => {
  const {
    tick
  } = animation(t);

  for (const tool of [
    "arrow",
    "box"
  ]) {
    const sync = t.mock.fn();

    const stroke = inkStroke(canvas(t), canvas(t), start(tool), 1, sync);

    stroke.move(points[1]);
    tick();
    stroke.move(points[2]);
    stroke.move(points[3]);
    tick();
    assert.deepEqual(sync.mock.calls[1].arguments[0].points, [
      points[0],
      points[3]
    ]);
    stroke.move(points[4]);
    stroke.cancel();
    tick();
    assert.equal(sync.mock.callCount(), 3);
    assert.equal(sync.mock.calls[2].arguments[0], undefined);
  }
});

test("选择录制区域只更新本地矩形，不需要录制通道", t => {
  const {
    tick
  } = animation(t);

  const layer = canvas(t);

  const stroke = inkStroke(canvas(t), layer, start("box"), 2);

  stroke.move(points[2]);
  tick();
  assert.deepEqual(layer.context.strokeRect.mock.calls[0].arguments, [
    0,
    0,
    200,
    124
  ]);
  assert.deepEqual(stroke.finish(points[4]).points, [
    points[0],
    points[4]
  ]);
});

test("回放文字沿用输入位置按比例分行绘制，追加不清屏，撤销重绘清空旧像素", t => {
  const mark = {
    ...start("text"),
    points: [
      points[3]
    ],
    text: "第一行\nSecond"
  };

  const small = canvas(t);

  const large = canvas(t, 2000, 1240);

  paint(small, [
    mark
  ]);
  paint(large, [
    mark
  ], true);
  assert.equal(large.context.clearRect.mock.callCount(), 0);
  const lines = small.context.fillText.mock.calls.map(call => {
    return call.arguments;
  });

  assert.deepEqual(lines.map(line => {
    return line[0];
  }), [
    "第一行",
    "Second"
  ]);
  assert.ok(lines[1][2] > lines[0][2]);

  for (const [
    i,
    [
      text,
      x,
      y
    ]
  ] of lines.entries()) {
    assert.deepEqual(large.context.fillText.mock.calls[i].arguments, [
      text,
      x * 2,
      y * 2
    ]);
  }

  paint(large, []);
  assert.equal(large.context.clearRect.mock.callCount(), 1);
});
