import assert from "node:assert/strict";
import test from "node:test";

import {
  beginDrag,
  trackDrag
} from "@/shared/capture/utils/drag";

const bounds = {
  x: 0,
  y: 0,
  width: 3840,
  height: 2160
};

const rect = {
  left: 0,
  top: 0,
  width: 1920,
  height: 1080
};

function point(x, y) {
  return {
    clientX: x,
    clientY: y
  };
}

// 主动推进一帧，复现鼠标事件比屏幕刷新快、松手和取消先于绘制的情况。
function simulate(tool, recoverSelection = false, options = {}) {
  const frames = new Map();

  let id = 0;

  const clock = {
    requestAnimationFrame(callback) {
      frames.set(++id, callback);

      return id;
    },
    cancelAnimationFrame(key) {
      frames.delete(key);
    }
  };

  const previews = [];

  const results = [];

  const tracker = trackDrag({
    action: beginDrag({
      tool,
      point: {
        x: 20,
        y: 20
      },
      selection: tool === "select" ? undefined : bounds,
      ...options,
      scale: 2,
      color: "#333"
    }),
    rect,
    bounds,
    recoverSelection,
    previewMark: value => {
      previews.push(value);
    },
    previewSelection: value => {
      previews.push(value);
    },
    select: value => {
      results.push(value);
    },
    commit: value => {
      results.push(value);
    }
  }, clock);

  function flush() {
    const callbacks = [
      ...frames.values()
    ];

    frames.clear();

    for (const callback of callbacks) {
      callback();
    }
  }

  return {
    tracker,
    previews,
    results,
    frames,
    flush
  };
}

test("高频选框每帧只产生一次预览，松手立即提交末点，延迟的回调不会覆盖结果", () => {
  const {
    tracker, previews, results, frames, flush
  } = simulate("select");

  for (let i = 1; i <= 200; i++) {
    tracker.update(point(i, 100));
  }

  assert.equal(frames.size, 1);
  flush();
  assert.deepEqual(previews, [
    {
      x: 20,
      y: 20,
      width: 380,
      height: 180
    }
  ]);
  tracker.update(point(205, 105));
  tracker.update(point(210, 110), true);
  flush();
  assert.equal(previews.length, 1);
  assert.deepEqual(results, [
    {
      x: 20,
      y: 20,
      width: 400,
      height: 200
    }
  ]);
});

test("拖回起点并在首帧前松手不应被当作单击全选", () => {
  const {
    tracker, results
  } = simulate("select");

  tracker.update(point(110, 100));
  tracker.update(point(10, 10), true);
  assert.deepEqual(results, [
    undefined
  ]);
});

test("截图浮层在有效预览后丢失指针捕获时提交最新选区并取消待绘制帧", () => {
  const {
    tracker, previews, results, flush, frames
  } = simulate("select", true);

  tracker.update(point(110, 100));
  flush();
  tracker.update(point(120, 110));
  tracker.interrupt();
  flush();
  assert.equal(frames.size, 0);
  assert.equal(previews.length, 1);
  assert.deepEqual(results, [
    {
      x: 20,
      y: 20,
      width: 220,
      height: 200
    }
  ]);
});

test("截图浮层松手坐标异常回到起点或落在同一轴时保留有效选区", () => {
  for (const end of [
    point(10, 10),
    point(10, 100),
    point(110, 10)
  ]) {
    const {
      tracker, results, flush
    } = simulate("select", true);

    tracker.update(point(110, 100));
    flush();
    tracker.update(end, true);
    assert.deepEqual(results, [
      {
        x: 20,
        y: 20,
        width: 200,
        height: 180
      }
    ]);
  }
});

test("截图浮层正常松手仍提交最终坐标，主动拖回起点仍可清空选区", () => {
  const normal = simulate("select", true);

  normal.tracker.update(point(110, 100));
  normal.flush();
  normal.tracker.update(point(130, 120), true);
  assert.deepEqual(normal.results, [
    {
      x: 20,
      y: 20,
      width: 240,
      height: 220
    }
  ]);

  const collapsed = simulate("select", true);

  collapsed.tracker.update(point(110, 100));
  collapsed.flush();
  collapsed.tracker.update(point(10, 10));
  collapsed.tracker.update(point(10, 10), true);
  assert.deepEqual(collapsed.results, [
    undefined
  ]);
});

test("无有效预览或普通编辑器的取消操作不会提交选区", () => {
  const pending = simulate("select", true);

  pending.tracker.update(point(110, 100));
  pending.tracker.interrupt();
  pending.flush();
  assert.deepEqual(pending.results, []);

  const editor = simulate("select");

  editor.tracker.update(point(110, 100));
  editor.flush();
  editor.tracker.interrupt();
  assert.deepEqual(editor.results, []);
});

test("已有选区快速移动后松手坐标异常或手势中断时保留有效位置", () => {
  const selection = {
    x: 10,
    y: 10,
    width: 200,
    height: 160
  };

  for (const end of [
    "stale",
    "interrupted",
    "before-frame"
  ]) {
    const {
      tracker, results, flush
    } = simulate("select", true, {
      selection
    });

    tracker.update(point(60, 50));

    if (end !== "before-frame") {
      flush();
    }

    if (end === "stale") {
      tracker.update(point(10, 10), true);
    } else {
      tracker.interrupt();
    }

    flush();
    assert.deepEqual(results, [
      {
        ...selection,
        x: 110,
        y: 90
      }
    ]);
  }
});

test("已有选区正常移动使用松手坐标，主动移回原位仍然有效", () => {
  const selection = {
    x: 10,
    y: 10,
    width: 200,
    height: 160
  };

  const normal = simulate("select", true, {
    selection
  });

  normal.tracker.update(point(60, 50));
  normal.flush();
  normal.tracker.update(point(70, 60), true);
  assert.deepEqual(normal.results, [
    {
      ...selection,
      x: 130,
      y: 110
    }
  ]);

  const returned = simulate("select", true, {
    selection
  });

  returned.tracker.update(point(60, 50));
  returned.flush();
  returned.tracker.update(point(10, 10));
  returned.tracker.update(point(10, 10), true);
  assert.deepEqual(returned.results, [
    selection
  ]);
});

test("调整选区大小时异常松手或中断保留最新尺寸，主动恢复原大小有效", () => {
  const selection = {
    x: 20,
    y: 20,
    width: 200,
    height: 160
  };

  const options = {
    selection,
    direction: "se",
    point: {
      x: 220,
      y: 180
    }
  };

  for (const end of [
    "stale",
    "interrupted",
    "returned",
    "normal"
  ]) {
    const {
      tracker, results, flush
    } = simulate("select", true, options);

    tracker.update(point(160, 130));
    flush();

    if (end === "interrupted") {
      tracker.interrupt();
    } else if (end === "returned") {
      tracker.update(point(110, 90));
      tracker.update(point(110, 90), true);
    } else {
      tracker.update(end === "normal" ? point(170, 140) : point(110, 90), true);
    }

    const expected = end === "returned" ? selection : {
      ...selection,
      width: end === "normal" ? 320 : 300,
      height: end === "normal" ? 260 : 240
    };

    assert.deepEqual(results, [
      expected
    ]);
  }
});

test("画笔保留系统合并事件和松手点，跳过重复坐标及越界的像素", () => {
  const {
    tracker, results, flush
  } = simulate("pen");

  tracker.update({
    ...point(15, 35),
    getCoalescedEvents: () => {
      return [
        point(11, 19),
        point(12, 22),
        point(15, 35)
      ];
    }
  });
  flush();
  tracker.update(point(800, 1100), true);
  assert.deepEqual(results[0].points, [
    {
      x: 20,
      y: 20
    },
    {
      x: 22,
      y: 38
    },
    {
      x: 24,
      y: 44
    },
    {
      x: 30,
      y: 70
    },
    {
      x: 1600,
      y: 2160
    }
  ]);
});

test("取消待绘制的标注不改变历史记录，也不会留下草稿", () => {
  const {
    tracker, previews, results, flush
  } = simulate("rectangle");

  tracker.update(point(91, 91));
  tracker.cancel();
  flush();
  assert.equal(previews.length, 0);
  assert.equal(results.length, 0);
});
