/** 检查宠物跑动边界、转向及连续互动时的动画生命周期。 */
import assert from "node:assert/strict";
import test from "node:test";

import planRun from "@/modules/pets/components/PetDesktop/planRun";
import startRoaming from "@/modules/pets/components/PetDesktop/startRoaming";

test("桌面猫狗往返时终点上下错开，跑动保持在工作区内并轮换四角", t => {
  let now = 0;

  t.mock.method(performance, "now", () => {
    return now;
  });
  const corners = new Set();

  let start = {
    x: 0.08,
    y: 0.8
  };

  for (const instant of [
    0,
    10_000,
    25_000,
    35_000
  ]) {
    now = instant;
    const cat = planRun("cat", start, 7500, 2000);

    const dog = planRun("dog", start, 0, 0);

    assert.ok(Math.abs(cat.end.y - dog.end.y) > 0.25);
    assert.ok(cat.duration <= 12_000 && dog.duration >= 1000);
    corners.add(cat.facing + String(cat.end.y < 0.5));

    for (const {
      facing, points, end
    } of [
        cat,
        dog
      ]) {
      assert.deepEqual(points[0], start);
      assert.deepEqual(points.at(-1), end);
      assert.equal(facing, start.x < 0.5 ? "right" : "left");
      assert.ok(Math.abs(start.x - end.x) > 0.39);

      for (const {
        x, y
      } of points) {
        assert.ok(x >= 0 && x <= 1 && y >= 0 && y <= 1);
      }
    }

    start = cat.end;
  }

  assert.equal(corners.size, 4);
});

test("连续互动暂停同一段动画，从原处恢复，回家后取消下一次出发", t => {
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      innerWidth: 1440,
      innerHeight: 900,
      setTimeout,
      clearTimeout
    }
  });
  t.after(() => {
    delete globalThis.window;
  });
  const movement = {
    playState: "running",

    /**
     * 模拟暂停当前位移动画。
     * @returns {void} 无返回值。
     */
    pause() {
      movement.playState = "paused";
    },

    /**
     * 模拟继续播放当前位移动画。
     * @returns {void} 无返回值。
     */
    play() {
      movement.playState = "running";
    },
    cancel: t.mock.fn()
  };

  const animate = t.mock.fn(() => {
    return movement;
  });

  const poses = [];

  const controller = startRoaming({
    offsetWidth: 110,
    offsetHeight: 110,
    animate
  }, "dog", ({
    pose
  }) => {
    poses.push(pose);
  });

  controller.react("feed");
  t.mock.timers.tick(1000);
  controller.react("play");
  t.mock.timers.tick(1250);
  assert.equal(movement.playState, "paused");
  t.mock.timers.tick(750);
  assert.equal(movement.playState, "running");
  assert.equal(animate.mock.callCount(), 1);
  movement.playState = "finished";
  movement.onfinish();
  assert.deepEqual(poses, [
    "run",
    "feed",
    "play",
    "run",
    "idle"
  ]);
  controller.stop();
  t.mock.timers.tick(10_000);
  assert.equal(animate.mock.callCount(), 1);
  assert.equal(movement.cancel.mock.callCount(), 1);
});
