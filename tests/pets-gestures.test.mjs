/**
 * 直接验证桌宠手势判定、临时走位、特殊表情及场景时钟，不访问桌面或真实存档。
 */
import assert from "node:assert/strict";
import test from "node:test";

import createAnimator from "@/modules/pets/animation/createAnimator";
import recognize from "@/modules/pets/interaction/behavior/recognize";
import nearby from "@/modules/pets/interaction/behavior/nearby";
import trace from "@/modules/pets/interaction/behavior/trace";
import perform from "@/modules/pets/interaction/stage/perform";
import Timeline from "@/modules/pets/interaction/stage/Timeline";
import kinds from "@/modules/pets/species/kinds";

/**
 * 生成一条水平指针轨迹。
 * @param xs 相对身位。
 * @param interval 每次采样的间隔毫秒数。
 * @param y 相对纵向位置。
 * @returns 带时标的手势样本。
 */
function line(xs, interval, y = 0) {
  return xs.map((x, i) => {
    return {
      x,
      y,
      at: i * interval
    };
  });
}

test("慢摸、快速挠痒、外围挥手和绕圈有不同反馈，普通划过与轻微抖动没有反馈", () => {
  const wave = [
    -.31,
    -.14,
    .04,
    .26,
    .09,
    -.15,
    -.27,
    .06,
    .28
  ];

  assert.equal(recognize(line(wave, 160)), "rub");
  assert.equal(recognize(line(wave, 80)), "tickle");
  assert.equal(recognize(line(wave, 120).map(p => {
    return {
      ...p,
      y: p.x,
      x: 0
    };
  })), "rub");
  assert.equal(recognize(line(wave, 100, 1)), "tease");
  assert.equal(recognize(line([
    -.5,
    -.24,
    0,
    .14,
    .39,
    .5
  ], 80)), undefined);
  const jitter = wave.map(x => {
    return x * .1;
  });

  assert.equal(recognize(line(jitter, 100)), undefined);

  for (const sign of [
    1,
    -1
  ]) {
    const circle = Array.from({
      length: 17
    }, (_value, i) => {
      return {
        x: Math.cos(i * Math.PI / 8),
        y: sign * Math.sin(i * Math.PI / 8),
        at: 80 * i
      };
    });

    assert.equal(recognize(circle), "circle");
    assert.equal(recognize(circle.slice(0, 8)), undefined);
    const smaller = trace(circle.map(({
      x, y
    }) => {
      return {
        x: x * 95,
        y: y * 95
      };
    }), 84);

    assert.equal(smaller.length, 12);
    assert.ok(smaller.every(p => {
      return Math.hypot(p.x, p.y) < 150;
    }));
    assert.ok(Math.hypot(smaller.at(-1).x, smaller.at(-1).y) < .01);
  }

  assert.deepEqual(trace(line([
    0,
    88,
    156,
    210,
    290
  ], 80), 90), []);
});

test("主动靠近为真实光标留出空间，固定与减少动态时不位移", () => {
  const actor = {
    x: 50,
    y: 50,
    size: 100,
    movable: true
  };

  const cursor = {
    x: 250,
    y: 50
  };

  const move = nearby(actor, cursor);

  assert.equal(move.dx, 124);
  assert.equal(move.dy, 0);
  assert.equal(nearby({
    ...actor,
    movable: false
  }, cursor).dx, 0);
  assert.equal(nearby(actor, actor).dx, 0);
});

test("全部物种在待机时追随指针，连续伸爪、被举起、眨眼和挠痒保持关节数值有效", () => {
  for (const kind of kinds) {
    const actor = createAnimator(kind);

    const input = {
      kind,
      pose: "idle",
      scene: "desktop",
      stage: 0,
      facing: "left",
      gaze: {
        x: 1,
        y: -.5,
        weight: 1
      }
    };

    const initial = actor.advance(input, .02);

    assert.equal(initial.gazeX ?? initial.ParamEyeBallX, -1, kind);
    assert.equal(initial.gazeY ?? initial.ParamEyeBallY, -.5, kind);

    for (const gesture of [
      "carry",
      "reach",
      "wink",
      "tickle",
      "yawn"
    ]) {
      let frame;

      for (let i = 0; i < 20; i++) {
        frame = actor.advance({
          ...input,
          gesture
        }, .025);
        assert.ok(Object.values(frame).every(value => {
          return Number.isFinite(value);
        }), `${kind} ${gesture}`);
      }

      if (gesture === "reach") {
        assert.ok(frame.ParamLiftFR > 25);
      } else if (gesture === "wink") {
        assert.equal(frame.eyeR ?? frame.ParamEyeROpen, 0);
      }
    }

    const motionless = actor.advance({
      ...input,
      reduced: true,
      gesture: "carry"
    }, .05);

    const still = actor.advance({
      ...input,
      reduced: true,
      gesture: "carry"
    }, 1.7);

    assert.deepEqual(motionless, still, kind);
    assert.equal(motionless.ParamLiftFR, kind === "cat" ? 5 : 0);
  }
});

test("演出占用、步态接续、边界限位、探头及清场不影响漫游原始变换", t => {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      innerWidth: 600,
      innerHeight: 400
    }
  });
  t.after(() => {
    delete globalThis.window;
  });
  const frames = [];

  const show = t.mock.fn();

  const hold = t.mock.fn();

  const cancel = t.mock.fn();

  const element = {
    getBoundingClientRect: () => {
      return {
        left: 100,
        top: 100
      };
    },
    style: {
      removeProperty: t.mock.fn()
    },
    animate: (keyframes, options) => {
      frames.push(keyframes);

      return {
        cancel,
        currentTime: options.duration
      };
    }
  };

  const player = {
    element,
    show,
    controller: {
      hold
    }
  };

  const actor = {
    x: 150,
    y: 150,
    size: 100,
    movable: true
  };

  const stage = perform(player, actor, false);

  stage.play({
    pose: "run",
    dx: 60
  }, 640);
  const [
    {
      gait
    }
  ] = show.mock.calls[0].arguments;

  assert.equal(gait.phase(), 2 * Math.PI);
  assert.equal(gait.project(30), 30);
  stage.play({
    pose: "run",
    dx: -500,
    dy: 450,
    edge: "left"
  }, 1450);
  assert.equal(frames.at(-1).at(-1).translate, "-100px 200px");
  assert.ok(show.mock.calls[1].arguments[0].gait.phase() > gait.phase());
  assert.match(element.style.clipPath, /inset/u);
  stage.stop();
  assert.equal(cancel.mock.callCount(), 2);
  assert.deepEqual(hold.mock.calls.map(item => {
    return item.arguments[0];
  }), [
    true,
    false
  ]);
  assert.equal(show.mock.calls.at(-1).arguments.length, 0);
  const fixed = perform(player, {
    ...actor,
    movable: false
  }, true);

  fixed.play({
    pose: "run",
    dx: 77
  }, 500);
  assert.equal(frames.length, 2);
  assert.equal(show.mock.calls.at(-1).arguments[0].pose, "idle");
  fixed.stop();
});

test("中途取消演出立即清掉所有延时动作，异步回调无法唤回旧场景", t => {
  t.mock.timers.enable({
    apis: [
      "setTimeout"
    ]
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      setTimeout,
      clearTimeout
    }
  });
  t.after(() => {
    delete globalThis.window;
  });
  const clock = new Timeline();

  const show = t.mock.fn();

  clock.finish = show;
  clock.after(100, show);
  clock.keep(500);
  clock.after(1000, show);
  clock.keep(1500);
  t.mock.timers.tick(600);
  assert.equal(show.mock.callCount(), 1);
  clock.dispose();
  clock.after(0, show);
  clock.keep(5000);
  t.mock.timers.tick(7000);
  assert.equal(show.mock.callCount(), 1);
});
