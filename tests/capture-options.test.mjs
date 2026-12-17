import assert from "node:assert/strict";
import test from "node:test";

import capturePlan from "@/modules/screenshot/main/screens/capturePlan";
import selectionAt from "@/modules/screenshot/utils/drag/selectionAt";
import anchoredBox from "@/modules/screenshot/utils/geometry/anchoredBox";
import pixelUnit from "@/modules/screenshot/components/Selection/pixelUnit";

const screen = {
  x: 0,
  y: 0,
  width: 1920,
  height: 1080
};

const display = {
  id: 71
};

const initial = {
  x: 560,
  y: 240,
  width: 800,
  height: 600
};

function image(id, bitmap = true) {
  const bytes = Buffer.alloc(32);

  if (bitmap) {
    bytes.writeInt32LE(screen.width, 18);
    bytes.writeInt32LE(-screen.height, 22);
  } else {
    bytes.writeUInt32BE(screen.width, 16);
    bytes.writeUInt32BE(screen.height, 20);
  }

  return {
    bytes,
    mime: bitmap ? "image/bmp" : "image/png",
    display: {
      id
    }
  };
}

test("预设尺寸按目标屏幕物理像素居中，拒绝越界、非整数或丢失显示器", () => {
  const plan = capturePlan();

  plan.begin({
    size: {
      width: 800,
      height: 600
    }
  }, display);
  plan.prepare([
    image(88),
    image(71)
  ]);
  assert.deepEqual(plan.initial(71), initial);
  assert.equal(plan.initial(88), undefined);
  assert.throws(() => {
    return plan.prepare([
      image(88)
    ]);
  }, /目标显示器/u);
  plan.begin({
    size: {
      width: 1921,
      height: 1080
    }
  }, display);
  assert.throws(() => {
    return plan.prepare([
      image(71, false)
    ]);
  }, /1920 × 1080/u);
  assert.throws(() => {
    return plan.begin({
      size: {
        width: 13.5,
        height: 10
      }
    }, display);
  }, /正整数/u);
});

test("只记忆确认过的区域，新画面按显示器编号匹配，取消不覆盖，变更布局后失效", () => {
  const plan = capturePlan();

  assert.throws(() => {
    return plan.begin({
      repeat: true
    });
  }, /手动截图/u);
  plan.begin({});
  plan.remember(image(71, false), initial);
  plan.confirm();
  plan.begin({});
  plan.remember(image(88), {
    ...initial,
    x: 0
  });
  plan.begin({
    repeat: true
  });
  const latest = image(71);

  assert.equal(plan.prepare([
    latest
  ])[0], latest);
  assert.equal(plan.displayId, 71);
  assert.deepEqual(plan.initial(71), initial);
  plan.reset();
  assert.throws(() => {
    return plan.begin({
      repeat: true
    });
  }, /手动截图/u);
});

test("延时有上限，取消立即中断定时器并清理计数", async () => {
  const plan = capturePlan();

  const controller = new AbortController();

  const events = [];

  const tick = value => {
    events.push(value);
  };

  await assert.rejects(plan.countdown(controller, tick, 61), /60 秒/u);
  const pending = plan.countdown(controller, tick, 10);

  plan.cancelDelay();
  await assert.rejects(pending, {
    name: "AbortError"
  });
  assert.deepEqual(events, [
    10,
    0
  ]);
});

test("尺寸输入固定九宫格锚点；零宽、超出边缘、非整数均不可提交", () => {
  assert.deepEqual(anchoredBox(initial, 400, 300, 4, screen), {
    x: 760,
    y: 390,
    width: 400,
    height: 300
  });
  assert.deepEqual(anchoredBox(initial, 400, 300, 8, screen), {
    x: 960,
    y: 540,
    width: 400,
    height: 300
  });
  assert.equal(anchoredBox(initial, 0, 100, 0, screen), undefined);
  assert.equal(anchoredBox(initial, 1400, 100, 0, screen), undefined);
  assert.equal(anchoredBox(initial, 40.5, 100, 0, screen), undefined);
});

test("物理尺寸与逻辑尺寸换算可逆，125%、150% 和 200% 不会因切换而累计偏差", () => {
  assert.equal(pixelUnit(800, 2), "400");

  for (const scale of [
    1,
    1.25,
    1.5,
    2,
    1920 / 1537
  ]) {
    for (let px = 1; px < 1920; px++) {
      const dip = Number(pixelUnit(px, scale));

      assert.equal(Math.round(dip * scale), px);
    }
  }
});

test("长宽比锁定时拖角与四边始终留在图内，中心移动保留尺寸", () => {
  const drag = {
    type: "select",
    start: {
      x: 1910,
      y: 1070
    }
  };

  const point = {
    x: 1920,
    y: 1080
  };

  assert.deepEqual(selectionAt(drag, point, screen, true, 16 / 9), {
    x: 1910,
    y: 1070,
    width: 10,
    height: 6
  });
  const move = {
    type: "move",
    box: initial,
    start: {
      x: 600,
      y: 270
    }
  };

  assert.deepEqual(selectionAt(move, point, screen, true, 4 / 3), {
    ...initial,
    x: 1120,
    y: 480
  });

  for (const direction of [
    "e",
    "w",
    "n",
    "s",
    "ne",
    "nw",
    "se",
    "sw"
  ]) {
    const resize = {
      type: "resize",
      box: initial,
      direction
    };

    for(const pos of [
      point,
      {
        x: 0,
        y: 0
      },
      {
        x: 810,
        y: 333
      }
    ]) {
      const {
        x, y, width, height
      } = selectionAt(resize, pos, screen, true, 4 / 3);

      assert.ok(x >= 0 && y >= 0 && x + width <= 1920 && y + height <= 1080, direction);
      assert.ok(Math.abs(3 * width - 4 * height) <= 4, direction);
    }
  }
});
