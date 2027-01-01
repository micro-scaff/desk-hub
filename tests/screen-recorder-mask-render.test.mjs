/**
 * 验证录制遮挡的样式快照、采样范围、重叠优先级及资源不足时的保护。
 */
import assert from "node:assert/strict";
import test from "node:test";

import createMaskPainter from "@/modules/screen-recorder/recorder/createMaskPainter";
import maskRects from "@/modules/screen-recorder/recorder/maskRects";
import geometry from "@/modules/screen-recorder/utils/geometry";

const box = {
  x: 120,
  y: 60,
  width: 480,
  height: 240
};

/**
 * 在模拟画布中记录源、目标、滤镜和采样范围，不读取设备画面。
 * @param t 用例上下文，用于恢复全局对象。
 * @returns 主画布上下文、临时画布列表和绘制日志。
 */
function surface(t) {
  const old = Object.getOwnPropertyDescriptor(globalThis, "document");

  const samples = [];

  const log = [];

  const ctx = {
    canvas: {},
    globalAlpha: 0.12,
    save: t.mock.fn(),
    restore: t.mock.fn(),
    fillRect(...rect) {
      assert.equal(ctx.globalAlpha, 1);
      log.push(`${ctx.fillStyle} ${rect.join(",")}`);
    },
    drawImage(image, ...rect) {
      const effect = ctx.imageSmoothingEnabled ? "blur" : "mosaic";

      log.push(`${effect} ${image.width}x${image.height} ${rect.join(",")}`);
    }
  };

  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      createElement() {
        const sample = {
          filter: "none",
          drawImage(source, ...rect) {
            assert.equal(source, (sample.filter === "none" ? ctx : sample).canvas);
            log.push(`${sample.filter} ${rect.join(",")}`);
          }
        };

        sample.canvas = {
          getContext: () => {
            return sample;
          }
        };
        samples.push(sample);

        return sample.canvas;
      }
    }
  });
  t.after(() => {
    if (old) {
      Object.defineProperty(globalThis, "document", old);
    } else {
      delete globalThis.document;
    }
  });

  return {
    ctx,
    samples,
    log
  };
}

test("从配置到录制锁定各框的样式，旧配置、透明色和无效样式回退纯黑", t => {
  const {
    ctx, samples, log
  } = surface(t);

  const area = geometry(1280, 720, 0);

  const masks = [
    {},
    {
      color: "#33ABcc"
    },
    {
      effect: "solid",
      color: "#FFFFFF00"
    },
    {
      effect: "invalid",
      color: "#00ff00"
    }
  ].map((style, i) => {
    return {
      ...style,
      x: i / 4,
      y: 0,
      width: 0.25,
      height: 0.5
    };
  });

  const rectangles = maskRects({
    masks,
    sourceId: "screen",
    maskSource: {
      id: "screen",
      width: 640,
      height: 360
    }
  }, {
    videoWidth: 1280,
    videoHeight: 720
  }, area, area);

  masks[1].color = "#c0ffee";
  createMaskPainter(rectangles, area.width, area.height)(ctx);
  assert.deepEqual(log, [
    "#000 0,0,320,360",
    "#33ABcc 320,0,320,360",
    "#000 640,0,320,360",
    "#000 960,0,320,360"
  ]);
  assert.equal(samples.length, 0);
});

test("特效只读写框内区域，纯色在采样前和输出时均有效，后续帧复用局部画布", t => {
  const {
    ctx, samples, log
  } = surface(t);

  const paint = createMaskPainter([
    {
      ...box,
      effect: "mosaic"
    },
    {
      ...box,
      x: 360,
      effect: "blur",
      strength: 9
    },
    {
      ...box,
      width: 300,
      effect: "solid",
      color: "#123456"
    }
  ], 1920, 1080);

  const solid = "#123456 120,60,300,240";

  paint(ctx);
  assert.deepEqual(log, [
    solid,
    "none 360,60,480,240,0,0,24,12",
    "#000 360,60,480,240",
    "blur(1px) 0,0",
    "blur 24x12 360,60,480,240",
    "none 120,60,480,240,0,0,20,10",
    "#000 120,60,480,240",
    "mosaic 20x10 120,60,480,240",
    solid
  ]);
  paint(ctx);
  assert.equal(samples.length, 2);
  assert.deepEqual(log.slice(0, 9), log.slice(9));
});

test("预览与录制画布按短边缩放强度，强度越高采样块越大", t => {
  const {
    samples
  } = surface(t);

  for (const scale of [
    1,
    0.5
  ]) {
    createMaskPainter([
      1,
      5,
      10
    ].map(strength => {
      return {
        ...box,
        width: box.width * scale,
        height: box.height * scale,
        effect: "mosaic",
        strength
      };
    }), 1920 * scale, 1080 * scale);
  }

  const widths = samples.map(sample => {
    return sample.canvas.width;
  });

  assert.deepEqual(widths.slice(0, 3), widths.slice(3));
  assert.ok(widths[0] > widths[1] && widths[1] > widths[2]);
});

test("采样失败、上下文丢失和滤镜不受支持时均保持纯黑遮挡", t => {
  const {
    ctx, samples, log
  } = surface(t);

  const mask = {
    ...box,
    effect: "blur",
    color: "#ff00ff"
  };

  const paint = createMaskPainter([
    mask
  ], 1920, 1080);

  samples[0].isContextLost = () => {
    return true;
  };

  paint(ctx);

  samples[0].drawImage = () => {
    throw new Error("采样失败");
  };

  paint(ctx);

  document.createElement = () => {
    return {
      getContext: () => {
        return {};
      }
    };
  };

  createMaskPainter([
    mask
  ], 1920, 1080)(ctx);
  const black = "#000 120,60,480,240";

  assert.deepEqual(log.slice(-3), [
    black,
    black,
    black
  ]);
});
