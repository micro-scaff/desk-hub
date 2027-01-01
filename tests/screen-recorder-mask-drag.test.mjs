/**
 * 使用实际遮挡手势验证选中、新建、移动和八方向缩放，兼顾水印与摄像头拖动。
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

const source = {
  id: "window:3:1",
  width: 800,
  height: 400
};

const existing = {
  x: 0.25,
  y: 0.25,
  width: 0.5,
  height: 0.5,
  effect: "mosaic",
  strength: 3
};

const style = {
  effect: "solid",
  color: "#2955ff"
};

/**
 * 注册实际 Hook，模拟宽 400、高 200 且有页面偏移的预览。
 * @param target 命中元素的遮挡索引、手柄或移动图层。
 * @returns 事件处理器、指针事件工厂及可检查的配置写入结果。
 */
function setup(target = {}) {
  const result = {};

  const editor = {
    style,
    selected: 1,
    select(index) {
      result.selected = index;
    }
  };

  const props = {
    value: {
      ...config(),
      sourceId: source.id,
      maskSource: source,
      masks: [
        existing,
        {
          ...existing,
          ...style
        }
      ]
    },
    change(patch) {
      result.patch = patch;
    },
    warn(text) {
      assert.equal(text, "");
    }
  };

  let handlers;

  /**
   * 将测试需要的真实指针回调留在渲染器之外。
   * @param input 事件注册接口。
   * @param input.bind 收集 Hook 返回的处理器。
   * @returns 无可见内容。
   */
  function Harness({
    bind
  }) {
    bind(useOverlayDrag(props, !target.move, source, editor));

    return null;
  }

  renderToStaticMarkup(createElement(Harness, {
    bind(value) {
      handlers = value;
    }
  }));

  const element = {
    getBoundingClientRect() {
      return {
        x: 20,
        y: 40,
        width: 400,
        height: 200
      };
    },
    setPointerCapture(id) {
      assert.equal(id, 1);
    },
    closest(selector) {
      const keys = {
        "[data-direction]": "direction",
        "[data-mask-index]": "maskIndex",
        "[data-move]": "move"
      };

      return Object.hasOwn(target, keys[selector]) ? {
        dataset: target
      } : null;
    }
  };

  return {
    ...handlers,
    props,
    result,

    /**
     * 将预览内的像素位置换成页面坐标。
     * @param x 预览横坐标。
     * @param y 预览纵坐标。
     * @param id 指针编号。
     * @returns 指针事件。
     */
    pointer(x, y, id = 1) {
      return {
        button: 0,
        pointerId: id,
        isPrimary: true,
        clientX: x + 20,
        clientY: y + 40,
        currentTarget: element,
        target: element
      };
    }
  };
}

test("遮挡、摄像头和水印的预览保留指针拖动，不绑定工具按键", () => {
  for (const target of [
    {
      maskIndex: "0"
    },
    {
      move: "cameraBox"
    },
    {
      move: "watermarkBox"
    }
  ]) {
    const {
      events
    } = setup(target);

    assert.equal(typeof events.onPointerDown, "function");
    assert.equal(events.onKeyDown, undefined);
    assert.equal(events.onKeyUp, undefined);
  }
});

test("空白区域反向框选时套用当前样式，松手后追加并选中新框", () => {
  const {
    events, pointer, result
  } = setup();

  events.onPointerDown(pointer(400, 200));
  events.onPointerMove(pointer(300, 150));
  assert.equal(result.patch, undefined);
  events.onPointerUp(pointer(300, 150));
  assert.equal(result.selected, 2);
  assert.equal(result.patch.maskSource, source);
  assert.deepEqual(result.patch.masks[2], {
    x: 0.75,
    y: 0.75,
    width: 0.25,
    height: 0.25,
    ...style
  });
});

test("已有框轻点只选中，拖动越界时锁在边缘并保留样式和其他框的顺序", () => {
  const {
    events, pointer, result, props
  } = setup({
    maskIndex: "0"
  });

  events.onPointerDown(pointer(180, 80));
  assert.equal(result.selected, 0);
  events.onPointerUp(pointer(179, 81));
  assert.equal(result.patch, undefined);
  events.onPointerDown(pointer(180, 80));
  events.onPointerMove(pointer(210, 120));
  events.onLostPointerCapture(pointer(90, 80, 2));
  assert.equal(result.patch, undefined);
  events.onPointerUp(pointer(-40, 300));
  assert.deepEqual(result.patch.masks[0], {
    ...existing,
    x: 0,
    y: 0.5
  });
  assert.equal(result.patch.masks[1], props.value.masks[1]);
  assert.equal(props.value.masks[0].x, 0.25);
});

test("八方向手柄只修改对应的边，并补偿手柄命中点偏差", () => {
  for (const direction of [
    "n",
    "ne",
    "e",
    "se",
    "s",
    "sw",
    "w",
    "nw"
  ]) {
    const {
      events, pointer, result
    } = setup({
      maskIndex: "0",
      direction
    });

    const west = direction.includes("w");

    const north = direction.includes("n");

    const x = west ? 104 : 296;

    const y = north ? 54 : 146;

    events.onPointerDown(pointer(x, y));
    events.onPointerUp(pointer(x + (west ? -50 : 50), y + (north ? -25 : 25)));
    assert.deepEqual(result.patch.masks[0], {
      ...existing,
      x: west ? 0.125 : 0.25,
      y: north ? 0.125 : 0.25,
      width: west || direction.includes("e") ? 0.625 : 0.5,
      height: north || direction.includes("s") ? 0.625 : 0.5
    }, direction);
  }
});

test("遮挡取消、失去捕获、跨选区、列表变化或缩成零时不会覆盖已确认的遮挡", () => {
  for (const interrupt of [
    "onPointerCancel",
    "onLostPointerCapture",
    "sourceId",
    "region",
    "masks",
    "empty"
  ]) {
    const {
      events, pointer, props, result
    } = setup({
      maskIndex: "0",
      direction: "e"
    });

    events.onPointerDown(pointer(300, 100));
    events.onPointerMove(pointer(350, 100));

    if (interrupt === "sourceId") {
      props.value = {
        ...props.value,
        sourceId: "window:7:0"
      };
    } else if (interrupt === "region" || interrupt === "masks") {
      props.value = {
        ...props.value,
        [interrupt]: interrupt === "masks" ? [] : existing
      };
    } else if (interrupt !== "empty") {
      events[interrupt](pointer(350, 100));
    }

    events.onPointerUp(pointer(interrupt === "empty" ? 100 : 350, 100));
    assert.equal(result.patch, undefined, interrupt);
  }
});

test("未开启遮挡编辑时摄像头、水印可拖动，松手后不再跟随指针", () => {
  for (const move of [
    "cameraBox",
    "watermarkBox"
  ]) {
    const {
      events, pointer, props, result
    } = setup({
      move
    });

    const box = props.value[move];

    events.onPointerDown(pointer(100, 100));
    events.onPointerMove(pointer(700, -200));
    events.onPointerUp(pointer(700, -200));
    events.onPointerMove(pointer(30, 150));
    assert.deepEqual(result.patch[move], {
      ...box,
      x: 1 - box.width,
      y: 0
    });
  }
});
