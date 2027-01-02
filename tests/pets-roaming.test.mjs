/**
 * 检查宠物跑动边界、真实足端落点、转向及连续互动时的动画生命周期。
 */
import assert from "node:assert/strict";
import test from "node:test";

import createAnimator from "@/modules/pets/animation/createAnimator";
import animateRoute from "@/modules/pets/desktop/roaming/animateRoute";
import initialPosition from "@/modules/pets/desktop/roaming/initialPosition";
import planQuiet from "@/modules/pets/desktop/roaming/planQuiet";
import planRoaming from "@/modules/pets/desktop/roaming/planRoaming";
import planRun from "@/modules/pets/desktop/roaming/planRun";
import startRoaming from "@/modules/pets/desktop/roaming/startRoaming";
import watchRoamingMode from "@/modules/pets/desktop/roaming/watchRoamingMode";
import petRules from "@/modules/pets/config/petRules";
import profiles from "@/modules/pets/model/cat/stages/profiles";
import registry from "@/modules/pets/model/registry";
import parts from "@/modules/pets/model/rig/parts";
import catalog from "@/modules/pets/species/catalog";
import kinds from "@/modules/pets/species/kinds";

test("各物种初始位置错开、安静模式沿本行往返，狭窄工作区内也不越界", () => {
  for (const width of [
    320,
    800,
    1440,
    1920
  ]) {
    const positions = new Set();

    for (const kind of kinds) {
      const start = initialPosition(kind, width, 768);

      positions.add(JSON.stringify(start));
      assert.ok(start.x >= 0 && start.x <= 1 && start.y >= 0 && start.y <= 1);
      const {
        end
      } = planQuiet(kind, start, width - 138, 138);

      assert.ok(end.x >= 0 && end.x <= 1);
      assert.equal(end.y, start.y);
      assert.deepEqual(planQuiet(kind, end, width - 138, 138).end, start);
    }

    assert.equal(positions.size, kinds.length);
  }
});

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

/**
 * 在固定大小的模拟工作区内观察实际交给合成器的路线和暂停状态。
 * @param t 测试上下文。
 * @returns 桌面容器及其动画。
 */
function fixture(t) {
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
  const observers = new Set();

  class Observer {
    constructor(callback) {
      this.onResize = callback;
    }

    observe() {
      observers.add(this.onResize);
    }

    disconnect() {
      observers.delete(this.onResize);
    }
  }
  Object.assign(window, {
    ResizeObserver: Observer
  });
  t.after(() => {
    delete globalThis.window;
  });
  const movement = {
    playState: "running",
    currentTime: 0,
    effect: {
      setKeyframes: t.mock.fn(),
      updateTiming: t.mock.fn()
    },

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

  const element = {
    style: {},
    offsetWidth: 138,
    offsetHeight: 138,
    animate: t.mock.fn(() => {
      return movement;
    })
  };

  return {
    element,
    observers,
    movement
  };
}

test("自主散步避开伙伴的停留位置，伙伴离开后恢复原路线", t => {
  const {
    element
  } = fixture(t);

  t.mock.method(Math, "random", () => {
    return .25;
  });
  const start = {
    x: 0,
    y: 1
  };

  const path = planRoaming(element, "cat", "quiet", start, 0);

  const dog = {
    getBoundingClientRect: () => {
      return {
        left: element.offsetWidth,
        top: window.innerHeight - element.offsetHeight,
        width: element.offsetWidth,
        height: element.offsetHeight
      };
    }
  };

  const walkers = [
    element,
    dog
  ];

  element.parentElement = {
    querySelectorAll: () => {
      return walkers;
    }
  };
  assert.ok(path);
  assert.equal(planRoaming(element, "cat", "quiet", start, 0), undefined);
  walkers.pop();
  assert.deepEqual(planRoaming(element, "cat", "quiet", start, 0), path);
});

test("切换模式和系统减少动态保留拖放位置、在途位置与剩余照顾反馈", t => {
  const {
    element, movement, observers
  } = fixture(t);

  const preference = Object.assign(new EventTarget(), {
    matches: false
  });

  Object.assign(window, {
    matchMedia: () => {
      return preference;
    }
  });
  t.mock.method(performance, "now", () => {
    return 0;
  });
  t.mock.method(Math, "random", () => {
    return 0.5;
  });

  const update = t.mock.fn();

  const controller = startRoaming(element, "rabbit", update, "fixed");

  controller.drag({
    x: 0.25,
    y: 0.75
  });
  controller.drop();
  const start = element.style.transform;

  controller.setMode("quiet");
  assert.equal(element.style.transform, start);
  const release = watchRoamingMode(controller, "active");

  const [
    frames,
    timing
  ] = element.animate.mock.calls[0].arguments;

  assert.equal(frames[0].transform, start);
  movement.currentTime = timing.duration * frames[6].offset;
  controller.react("play", 1000);
  t.mock.timers.tick(400);
  preference.matches = true;
  preference.dispatchEvent(new Event("change"));
  assert.equal(observers.size, 0);
  assert.equal(element.style.transform, frames[6].transform);
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "play");
  t.mock.timers.tick(600);
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "idle");
  preference.matches = false;
  preference.dispatchEvent(new Event("change"));
  assert.equal(element.animate.mock.calls[1].arguments[0][0].transform, frames[6].transform);
  release();
  controller.stop();
  assert.equal(observers.size, 0);
});

test("跑动暂停后调整桌宠大小与工作区比例，当前位置和步态相位不跳变", t => {
  const {
    element, movement, observers
  } = fixture(t);

  const update = t.mock.fn();

  const controller = startRoaming(element, "turtle", update, "active");

  const [
    frames,
    timing
  ] = element.animate.mock.calls[0].arguments;

  const [
    {
      gait
    }
  ] = update.mock.calls.at(-1).arguments;

  movement.currentTime = frames[4].offset * timing.duration;
  const phase = gait.phase();

  const {
    period
  } = gait;

  controller.hover(true);
  Object.assign(window, {
    innerHeight: 600
  });
  element.offsetWidth = 260;
  element.offsetHeight = 260;

  for (const resize of observers) {
    resize();
  }

  const [
    next
  ] = movement.effect.setKeyframes.mock.calls[0].arguments;

  const [
    {
      duration
    }
  ] = movement.effect.updateTiming.mock.calls[0].arguments;

  assert.ok(Math.abs(movement.currentTime - duration * next[4].offset) < 1e-6);
  assert.equal(movement.playState, "paused");
  assert.ok(Math.abs(gait.phase() - phase) < 1e-6);
  assert.ok(gait.period > period);
  controller.hover(false);
  assert.equal(movement.playState, "running");
  movement.currentTime += gait.period;
  assert.ok(Math.abs(gait.phase() - phase - 2 * Math.PI) < 1e-6);
  controller.drag({
    x: 0.5,
    y: 0.5
  });
  assert.equal(observers.size, 0);
  controller.stop();
});

test("小蛇连续右键改道时从当前显示位置接续蛇身波形，转向后仍按新路线推进", t => {
  const {
    element, movement
  } = fixture(t);

  const update = t.mock.fn();

  const controller = startRoaming(element, "snake", update, "active");

  let left = 0;

  element.getBoundingClientRect = () => {
    return {
      left,
      top: 381
    };
  };

  movement.cancel.mock.mockImplementation(() => {
    movement.currentTime = null;
    left = 0;
  });
  controller.moveTo({
    x: 1440,
    y: 450
  });
  movement.currentTime = element.animate.mock.calls.at(-1).arguments[1].duration / 2;
  left = 651;
  const phase = update.mock.calls.at(-1).arguments[0].gait.phase();

  controller.moveTo({
    x: 0,
    y: 450
  });
  const [
    {
      gait, facing
    }
  ] = update.mock.calls.at(-1).arguments;

  assert.equal(element.animate.mock.calls.at(-1).arguments[0][0].transform, "translate(calc(50vw - 50%), calc(50vh - 50%))");
  assert.equal(facing, "left");
  assert.ok(phase > 0);
  assert.equal(gait.phase(), phase);
  movement.currentTime = gait.period / 4;
  assert.ok(Math.abs(gait.phase() - phase - Math.PI / 2) < 1e-9);
  controller.stop();
});

const walkingKinds = [
  "cat",
  "dog",
  "hamster",
  "duck"
];

/**
 * 跟踪实际足掌的趾端，连续着地的每一帧都需与首次落脚处重合。
 * @param kind 待验证的物种。
 * @param stage 参与当前路线的成长阶段。
 * @returns 按路线取样并记录落脚点的验证器。
 */
function checkFeet(kind, stage = 0) {
  const driver = createAnimator(kind);

  const independent = registry(kind);

  /**
   * 新猫模型的掌底位于整腿贴图最后两成，承重时脚掌绕特定的趾心展开。
   * @param pose 这一帧的网格投影。
   * @param id 四肢编号。
   * @returns 原画中实际接地的趾心坐标。
   */
  function contact(pose, id) {
    if (kind !== "cat") {
      return pose[`Paws_Foot${id}`].point(0, 10);
    }

    const {
      toe, sole
    } = id.startsWith("F") ? profiles[stage].arm : profiles[stage].haunch;

    return pose[`${id}Paw`].point(toe, (sole - .8) / .2);
  }

  const ground = {};

  const checked = new Set();

  const ids = kind === "duck" ? [
    "L",
    "R"
  ] : [
    "FL",
    "FR",
    "HL",
    "HR"
  ];

  return (gait, travel = 0, dt = 0) => {
    const frame = driver.advance({
      kind,
      stage,
      pose: "run",
      scene: "desktop",
      gait
    }, dt);

    const pose = independent ? independent.parts(frame, stage) : parts(kind, frame, {});

    for (const id of ids) {
      if (frame[`ParamLift${id}`] > 0) {
        ground[id] = undefined;

        continue;
      }

      const [
        toe
      ] = contact(pose, id);

      if (ground[id] !== undefined) {
        checked.add(id);
      }

      ground[id] ??= toe + travel;
      assert.ok(Math.abs(toe + travel - ground[id]) < 1e-8, `${kind} ${id} 在 ${travel} 处滑步`);
    }

    return checked.size;
  };
}

test("猫狗、短足和双足改道后承接原来迈出的脚，缩放也不会换腿", t => {
  const {
    element, observers, movement
  } = fixture(t);

  const update = t.mock.fn();

  element.getBoundingClientRect = () => {
    return {
      left: 150,
      top: 40
    };
  };

  for (const kind of walkingKinds) {
    element.offsetWidth = 69;
    element.offsetHeight = 69;
    movement.currentTime = 0;
    const controller = startRoaming(element, kind, update, "active");

    /**
     * 比较同一弧长下的原始步态，实际投影的落脚点由 checkFeet 校验。
     * @returns 当前路线的实际关节值。
     */
    function pose() {
      const [
        {
          gait
        }
      ] = update.mock.calls.at(-1).arguments;

      return createAnimator(kind).advance({
        kind,
        stage: 0,
        scene: "desktop",
        pose: "run",
        gait: {
          ...gait,
          project: undefined
        }
      }, 0);
    }

    movement.currentTime = 370;
    const before = pose();

    const sample = checkFeet(kind);

    sample(update.mock.calls.at(-1).arguments[0].gait);
    movement.cancel.mock.mockImplementation(() => {
      movement.currentTime = 0;
    });
    controller.moveTo({
      x: 900,
      y: 48
    });
    assert.deepEqual(pose(), before);
    assert.ok(sample(update.mock.calls.at(-1).arguments[0].gait) > 0, kind);
    element.offsetWidth = 270;
    element.offsetHeight = 270;

    for (const resize of observers) {
      resize();
    }

    assert.deepEqual(pose(), before);
    controller.stop();
  }
});

test("右键直线路线中途改变显示大小，每走新画幅的六成仍对应一整步", t => {
  const {
    element, movement, observers
  } = fixture(t);

  const update = t.mock.fn();

  const controller = startRoaming(element, "cat", update, "active");

  element.getBoundingClientRect = () => {
    return {
      left: 0,
      top: 0
    };
  };

  controller.moveTo({
    x: 1440,
    y: 0
  });
  const [
    {
      gait
    }
  ] = update.mock.calls.at(-1).arguments;

  movement.currentTime = 2000;
  const phase = gait.phase();

  element.offsetWidth = 240;
  element.offsetHeight = 240;

  for (const resize of observers) {
    resize();
  }

  const [
    {
      duration
    }
  ] = movement.effect.updateTiming.mock.calls[0].arguments;

  // 水平路程为 1440 - 240 像素，前进 144 像素对应一个完整步态周期。
  movement.currentTime += duration * 144 / 1200;
  assert.ok(Math.abs(gait.phase() - phase - 2 * Math.PI) < 1e-6);
  controller.stop();
});

test("短足宠物在快速行走中放大，四脚继续原来的支撑和回摆", t => {
  const {
    element, movement, observers
  } = fixture(t);

  const update = t.mock.fn();

  const controller = startRoaming(element, "hamster", update, "active");

  element.getBoundingClientRect = () => {
    return {
      left: 0,
      top: 0
    };
  };

  controller.moveTo({
    x: 1440,
    y: 0
  });
  const [
    {
      gait
    }
  ] = update.mock.calls.at(-1).arguments;

  movement.currentTime = 1370;
  const input = {
    kind: "hamster",
    pose: "run",
    stage: 0,
    scene: "desktop",
    gait
  };

  const before = createAnimator(input.kind).advance(input, 0);

  element.offsetWidth = 320;
  element.offsetHeight = 320;

  for (const resize of observers) {
    resize();
  }

  assert.ok(gait.period > gait.initialPeriod);
  const after = createAnimator(input.kind).advance(input, 0);

  assert.equal(before.ParamRun, 1);
  assert.ok(Number.isFinite(before.ParamStepFL));

  for (const [
    key,
    value
  ] of Object.entries(before)) {
    assert.ok(Math.abs(value - after[key]) < 1e-6, key);
  }

  controller.stop();
});

test("连续互动暂停同一段动画，从原处恢复，回家后取消下一次出发", t => {
  const {
    element, movement
  } = fixture(t);

  const {
    animate
  } = element;

  const poses = [];

  const controller = startRoaming(element, "dog", ({
    pose
  }) => {
    poses.push(pose);
  }, "active");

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

test("默认安静漫游错开首次出发，悬停和照顾均结束才恢复，减少动态时始终静止", t => {
  const {
    element, movement
  } = fixture(t);

  t.mock.method(Math, "random", () => {
    return 0;
  });
  const update = t.mock.fn();

  const cat = startRoaming(element, "cat", update);

  const dog = startRoaming({
    ...element,
    style: {}
  }, "dog", update);

  t.mock.timers.tick(29_999);
  assert.equal(element.animate.mock.callCount(), 0);
  cat.hover(true);
  t.mock.timers.tick(1);
  assert.equal(element.animate.mock.callCount(), 0);
  cat.hover(false);
  assert.equal(element.animate.mock.callCount(), 1);
  cat.hover(true);
  cat.react("play");
  t.mock.timers.tick(2000);
  assert.equal(movement.playState, "paused");
  cat.hover(false);
  assert.equal(movement.playState, "running");
  cat.stop();
  t.mock.timers.tick(14_000);
  assert.equal(element.animate.mock.callCount(), 2);
  dog.stop();
  const fixed = startRoaming(element, "cat", update, "fixed");

  fixed.react("play");
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "play");
  t.mock.timers.tick(120_000);
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "idle");
  assert.equal(element.animate.mock.callCount(), 2);
  fixed.react("feed");
  t.mock.timers.tick(59_999);
  fixed.react("pet");
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "feed");
  t.mock.timers.tick(1);
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "idle");
  fixed.react("rest");
  t.mock.timers.tick(179_999);
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "rest");
  t.mock.timers.tick(1);
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "idle");
  fixed.stop();
});

test("安静模式在底边往返，窄屏不越界，每段不超过两个身位", () => {
  for (const width of [
    0,
    100,
    400,
    3840
  ]) {
    for (const kind of [
      "cat",
      "dog"
    ]) {
      const start = {
        x: kind === "cat" ? 0 : 1,
        y: 1
      };

      const {
        end
      } = planQuiet(kind, start, width, 138);

      assert.ok(end.x >= 0 && end.x <= 1);
      assert.equal(end.y, 1);
      assert.ok(Math.abs(end.x - start.x) * width <= 276);
      assert.deepEqual(planQuiet(kind, end, width, 138).end, start);
    }
  }
});

test("拖动取消旧的活泼路线，松开后从最终落点继续，悬停变化不抢走拖动", t => {
  const {
    element, movement
  } = fixture(t);

  const update = t.mock.fn();

  const controller = startRoaming(element, "cat", update, "active");

  controller.hover(true);
  controller.drag({
    x: 0.5,
    y: 0.25
  });
  controller.hover(false);
  assert.equal(movement.onfinish, null);
  assert.equal(movement.cancel.mock.callCount(), 1);
  assert.equal(update.mock.calls.at(-1).arguments[0].paused, true);
  controller.drag({
    x: 0.75,
    y: 0.5
  });
  const landed = element.style.transform;

  assert.equal(landed, "translate(calc(75vw - 75%), calc(50vh - 50%))");
  t.mock.timers.tick(10_000);
  controller.drop();
  t.mock.timers.tick(1399);
  assert.equal(element.animate.mock.callCount(), 1);
  t.mock.timers.tick(2500);
  assert.equal(element.animate.mock.callCount(), 2);
  assert.equal(element.animate.mock.calls[1].arguments[0][0].transform, landed);
  controller.stop();
});

test("拖放后安静漫游沿落点往返，原先的出发计时失效", t => {
  const {
    element, movement
  } = fixture(t);

  const controller = startRoaming(element, "dog", t.mock.fn());

  t.mock.timers.tick(45_000);
  controller.drag({
    x: 0.25,
    y: 0.75
  });
  controller.drop();
  t.mock.timers.tick(29_999);
  assert.equal(element.animate.mock.callCount(), 0);
  t.mock.timers.tick(30_001);
  const [
    [
      start,
      end
    ]
  ] = element.animate.mock.calls[0].arguments;

  assert.equal(start.transform, "translate(calc(25vw - 25%), calc(75vh - 75%))");
  assert.match(end.transform, /calc\(75vh - 75%\)/u);
  assert.notEqual(start.transform, end.transform);
  movement.onfinish();
  t.mock.timers.tick(60_000);
  assert.deepEqual(element.animate.mock.calls[1].arguments[0], [
    end,
    start
  ]);
  controller.stop();
});

test("固定模式仍可拖动，正在进食的宠物保持反馈且不会自动移走", t => {
  const {
    element
  } = fixture(t);

  const update = t.mock.fn();

  const controller = startRoaming(element, "dog", update, "fixed");

  controller.react("feed");
  controller.drag({
    x: 0,
    y: 0
  });
  controller.drop();
  t.mock.timers.tick(59_999);
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "feed");
  t.mock.timers.tick(120_000);
  assert.equal(update.mock.calls.at(-1).arguments[0].pose, "idle");
  assert.equal(element.style.transform, "translate(calc(0vw - 0%), calc(0vh - 0%))");
  assert.equal(element.animate.mock.callCount(), 0);
  controller.stop();
});

test("左右走过弯道时，支撑脚跨关键帧保持同一水平落点，首尾两步也有完整步幅", t => {
  const {
    element, movement
  } = fixture(t);

  Object.assign(window, {
    innerWidth: 512,
    innerHeight: 512
  });
  element.offsetWidth = 256;
  element.offsetHeight = 256;

  for (const direction of [
    1,
    -1
  ]) {
    const start = direction > 0 ? 0 : 256;

    // 先水平走 64，再斜走 80（横 48，纵 64），支撑脚的落点位于弯后 10 处。
    const points = [
      {
        x: start / 256,
        y: 0
      },
      {
        x: (start + direction * 64) / 256,
        y: 0
      },
      {
        x: (start + direction * 112) / 256,
        y: .25
      }
    ];

    const route = animateRoute(element, {
      points,
      facing: direction > 0 ? "right" : "left",
      end: points.at(-1),
      minimumPeriod: 300,
      duration: 1440
    });

    for (let distance = 48; distance <= 96; distance++) {
      movement.currentTime = distance * 10;
      const x = route.current().x * 256 + direction * route.gait.project(74 - distance);

      assert.ok(Math.abs(x - (start + direction * 70)) < 1e-8);
    }

    movement.currentTime = 0;
    assert.ok(Math.abs(route.gait.project(-20) + 20) < 1e-8);
    movement.currentTime = 1440;
    assert.ok(Math.abs(route.gait.project(20) - 12) < 1e-8);

    for (const kind of walkingKinds) {
      const stages = catalog[kind].atlasStages?.length ?? 1;

      for (let stage = 0; stage < stages; stage++) {
        const sample = checkFeet(kind, stage);

        let checked = 0;

        for (let distance = 0; distance <= 144; distance++) {
          movement.currentTime = distance * 10;
          checked = sample(route.gait, direction * route.current().x * 256, .01);
        }

        assert.equal(checked, kind === "duck" ? 2 : 4, `${kind} ${stage} 弯道接地`);
      }
    }

    route.cancel();
  }
});

test("桌宠改道向上移动时不再向后蹬，工作区比例变化后按新方向落脚", t => {
  const {
    element, movement, observers
  } = fixture(t);

  element.getBoundingClientRect = () => {
    return {
      left: 100,
      top: 500
    };
  };

  const update = t.mock.fn();

  const controller = startRoaming(element, "cat", update, "active");

  controller.moveTo({
    x: 169,
    y: 169
  });
  const vertical = update.mock.calls.at(-1).arguments[0].gait;

  movement.currentTime = 100;
  assert.equal(vertical.project(24), 0);
  controller.moveTo({
    x: 469,
    y: 169
  });
  const diagonal = update.mock.calls.at(-1).arguments[0].gait;

  assert.ok(Math.abs(diagonal.project(-20) + 12) < 1e-8);
  Object.assign(window, {
    innerHeight: 519
  });

  for (const resize of observers) {
    resize();
  }

  assert.ok(Math.abs(diagonal.project(20) - 20 * 300 / Math.hypot(300, 200)) < 1e-8);
  controller.stop();
});

test("步态按路线弧长分配时间，经过 0.6 个身位恰好完成一个周期", t => {
  const {
    element, movement
  } = fixture(t);

  const update = t.mock.fn();

  const controller = startRoaming(element, "cat", update, "active");

  const [
    frames,
    timing
  ] = element.animate.mock.calls[0].arguments;

  const [
    {
      gait
    }
  ] = update.mock.calls.at(-1).arguments;

  assert.equal(timing.easing, "linear");
  assert.equal(frames[0].offset, 0);
  assert.equal(frames.at(-1).offset, 1);
  assert.ok(gait.period >= 320);
  assert.equal(timing.fill, "both");
  assert.ok(movement.currentTime < 0);
  assert.equal(gait.phase(), 0);
  movement.currentTime /= 2;
  assert.equal(gait.phase(), 0, "原地起身期间不应消耗第一步的行进距离");

  for (let i = 1; i < frames.length; i++) {
    assert.ok(frames[i].offset > frames[i - 1].offset);
  }

  movement.currentTime = gait.period / 4;
  assert.ok(Math.abs(gait.phase() - Math.PI / 2) < 1e-9);
  controller.hover(true);
  assert.equal(movement.playState, "paused");
  controller.hover(false);
  assert.equal(update.mock.calls.at(-1).arguments[0].gait, gait);
  movement.onfinish();
  assert.equal(update.mock.calls.at(-1).arguments[0].gait, undefined);
  controller.stop();
});

test("乌龟慢行、兔子快跳，所有物种的路线时钟都与实际位移同步", t => {
  const {
    element, movement
  } = fixture(t);

  const update = t.mock.fn();

  t.mock.method(Math, "random", () => {
    return 0.5;
  });
  const periods = {};

  for (const kind of kinds) {
    const controller = startRoaming(element, kind, update);

    t.mock.timers.tick(61_000);
    const [
      {
        gait
      }
    ] = update.mock.calls.at(-1).arguments;

    periods[kind] = gait.period;
    const [
      ,
      {
        duration
      }
    ] = element.animate.mock.calls.at(-1).arguments;

    // 随机数为 0.5 时走 1.2 个画幅，完整路线恰好两个周期。
    movement.currentTime = duration;
    assert.ok(Math.abs(gait.phase() - 4 * Math.PI) < 1e-8);
    controller.stop();
  }

  assert.ok(periods.turtle > periods.cat * 2);
  assert.ok(periods.rabbit < periods.cat);
});

test("桌面和预览默认使用 50% 尺寸，存档指定的比例优先", () => {
  assert.equal(petRules.defaultDesktopScale, 50);
  assert.equal(petRules.desktopSize(0), 69);
  assert.equal(petRules.desktopSize(1), 83);
  assert.equal(petRules.desktopSize(2), 96);
  assert.equal(petRules.desktopSize(0, 100), 138);
  assert.equal(petRules.desktopSize(2, 150), 288);
});

test("最小桌面尺寸下，各物种跑动不超过预览步频的两倍，脚步仍跟随路线", t => {
  const {
    element, movement
  } = fixture(t);

  element.offsetWidth = petRules.desktopSize(0);
  element.offsetHeight = element.offsetWidth;
  const update = t.mock.fn();

  t.mock.method(Math, "random", () => {
    return .5;
  });

  for (const kind of kinds) {
    const controller = startRoaming(element, kind, update, "active");

    const [
      {
        gait
      }
    ] = update.mock.calls.at(-1).arguments;

    const {
      stride, period
    } = catalog[kind].motion;

    assert.ok(gait.period * stride >= period * 500, kind);
    movement.currentTime = gait.period * stride;
    assert.ok(Math.abs(gait.phase() - 2 * Math.PI * stride) < 1e-9, kind);
    controller.stop();
  }
});

test("散步的落脚节奏随宠物尺寸变化，长大后同样距离迈步更少", t => {
  const {
    element, movement
  } = fixture(t);

  const update = t.mock.fn();

  t.mock.method(Math, "random", () => {
    return 0.5;
  });

  for (const size of [
    138,
    165,
    192
  ]) {
    element.offsetWidth = size;
    const controller = startRoaming(element, "cat", update);

    t.mock.timers.tick(44_000);
    const [
      {
        gait
      }
    ] = update.mock.calls.at(-1).arguments;

    assert.ok(Math.abs(gait.period - size * 6) < 1e-6);
    movement.currentTime = gait.period;
    assert.ok(Math.abs(gait.phase() - 2 * Math.PI) < 1e-9);
    controller.stop();
  }
});

test("活泼模式从当前显示位置改道，目标居中，边缘限位，到达后继续漫游", t => {
  const {
    element, movement
  } = fixture(t);

  const update = t.mock.fn();

  const controller = startRoaming(element, "cat", update, "active");

  element.getBoundingClientRect = () => {
    return {
      left: 651,
      top: 381
    };
  };

  controller.moveTo({
    x: 0,
    y: 899
  });
  assert.equal(movement.cancel.mock.callCount(), 1);
  const [
    frames
  ] = element.animate.mock.calls.at(-1).arguments;

  assert.equal(frames[0].transform, "translate(calc(50vw - 50%), calc(50vh - 50%))");
  assert.equal(frames[1].transform, "translate(calc(0vw - 0%), calc(100vh - 100%))");
  assert.equal(update.mock.calls.at(-1).arguments[0].facing, "left");
  controller.hover(true);
  assert.equal(movement.playState, "running");
  controller.hover("hold");
  assert.equal(movement.playState, "paused");
  controller.hover(false);
  assert.equal(movement.playState, "running");

  element.getBoundingClientRect = () => {
    return {
      left: 0,
      top: 762
    };
  };

  controller.moveTo({
    x: 720,
    y: 450
  });
  assert.equal(movement.cancel.mock.callCount(), 2);
  assert.equal(update.mock.calls.at(-1).arguments[0].facing, "right");
  movement.onfinish();
  assert.equal(element.style.transform, frames[0].transform);
  controller.hover(false);
  t.mock.timers.tick(4000);
  assert.equal(element.animate.mock.callCount(), 4);
  controller.stop();
});

test("安静、固定、照顾和拖动期间不响应右键目标", t => {
  const {
    element
  } = fixture(t);

  const point = {
    x: 100,
    y: 200
  };

  for (const mode of [
    "quiet",
    "fixed",
    "active"
  ]) {
    const controller = startRoaming(element, "dog", t.mock.fn(), mode);

    if (mode === "active") {
      controller.react("feed");
    }

    const before = element.animate.mock.callCount();

    controller.moveTo(point);
    assert.equal(element.animate.mock.callCount(), before);
    t.mock.timers.tick(61_000);
    controller.drag({
      x: 0.4,
      y: 0.3
    });
    const count = element.animate.mock.callCount();

    controller.moveTo(point);
    assert.equal(element.animate.mock.callCount(), count);
    controller.stop();
  }
});
