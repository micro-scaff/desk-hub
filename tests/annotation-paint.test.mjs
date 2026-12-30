import assert from "node:assert/strict";
import test from "node:test";

import {
  paint
} from "@/shared/capture/utils/drawing";

function point(x, y) {
  return {
    x,
    y
  };
}

const mark = {
  color: "#445566",
  lineWidth: 4,
  points: [
    point(10, 10),
    point(80, 10),
    point(40, 50),
    point(40, 0)
  ]
};

/**
 * 检查传给原生 Canvas 的绘制次序，截图内容本身不写入测试文件。
 * @returns 模拟画布上下文与按时间顺序保存的调用记录。
 */
function recorder() {
  const calls = [];

  const context = {
    canvas: {
      width: 100,
      height: 100
    }
  };

  for (const key of [
    "save",
    "restore",
    "beginPath",
    "moveTo",
    "lineTo",
    "closePath",
    "arc",
    "ellipse",
    "clip",
    "clearRect",
    "drawImage",
    "fill",
    "stroke",
    "fillRect",
    "fillText",
    "strokeText",
    "setLineDash"
  ]) {
    context[key] = (...args) => {
      calls.push({
        key,
        args
      });
    };
  }

  return {
    context,
    calls
  };
}

test("自交的记号笔一次合成，透明处不因路径相交重复加深", () => {
  const {
    context, calls
  } = recorder();

  paint(context, {
    ...mark,
    tool: "marker",
    opacity: 0.4
  });
  assert.equal(calls.filter(call => {
    return call.key === "fill";
  }).length, 1);
  assert.equal(context.globalAlpha, 0.4);
});

test("椭圆橡皮擦先裁剪并清空局部，再从最初的透明底图恢复", () => {
  const {
    context, calls
  } = recorder();

  const image = {};

  paint(context, {
    ...mark,
    tool: "eraser",
    region: "ellipse"
  }, context.canvas, image);
  const effects = calls.filter(call => {
    return [
      "ellipse",
      "clip",
      "clearRect",
      "drawImage"
    ].includes(call.key);
  });

  assert.deepEqual(
      effects.map(call => {
        return call.key;
      }),
      [
        "ellipse",
        "clip",
        "clearRect",
        "drawImage"
      ]
  );
  assert.equal(effects.at(-1).args[0], image);
});

test("双向实心三角与虚线独立绘制，短线的箭头不越过端点", () => {
  const {
    context, calls
  } = recorder();

  paint(context, {
    ...mark,
    tool: "arrow",
    direction: "both",
    head: "filled",
    dash: "dash",
    arrowSize: 10,
    points: [
      point(3, 12),
      point(6, 12)
    ]
  });
  assert.equal(calls.filter(call => {
    return call.key === "fill";
  }).length, 2);
  assert.equal(calls.findLast(call => {
    return call.key === "setLineDash";
  }).args[0].length, 0);

  for (const call of calls) {
    if (call.key === "lineTo") {
      assert.ok(call.args[0] >= 3 && call.args[0] <= 6);
    }
  }
});

test("多行文字的背景只填充一次，每行先描边后绘制内容", () => {
  const {
    context, calls
  } = recorder();

  paint(context, {
    ...mark,
    tool: "text",
    text: "第一行\nSecond",
    backgroundOpacity: 0.8,
    outlineWidth: 2
  });
  const labels = calls.filter(call => {
    return [
      "fillRect",
      "strokeText",
      "fillText"
    ].includes(call.key);
  });

  assert.deepEqual(
      labels.map(call => {
        return call.key;
      }),
      [
        "fillRect",
        "strokeText",
        "fillText",
        "strokeText",
        "fillText"
      ]
  );
  assert.equal(labels[2].args[0], "第一行");
  assert.equal(labels[4].args[0], "Second");
  assert.ok(labels[4].args[2] > labels[2].args[2]);
});
