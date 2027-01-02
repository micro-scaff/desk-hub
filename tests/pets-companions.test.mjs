/** 在虚拟桌面和时钟中运行真实双宠调度、场景和动作，校验上桌、让路和回程。 */
import {
  Heart,
  Sparkles
} from "lucide-react";

import assert from "node:assert/strict";
import {
  registerHooks
} from "node:module";
import test from "node:test";

import {
  carePet,
  createPet,
  petRules
} from "@/modules/pets/domain";
import initialPosition from "@/modules/pets/desktop/roaming/initialPosition";
import {
  socialize
} from "@/modules/pets/interaction/social";
import bridge from "@/modules/pets/ipc/bridge";

// 只替换需要浏览器渲染的 TSX 入口，保留实际的互动场景、共享时钟和动作编排。
const views = new Set([
  "./MovingProp",
  "./NightNest",
  "./Butterfly",
  "../ui/offer"
]);

const loader = registerHooks({
  resolve(id, context, next) {
    return views.has(id) ? {
      shortCircuit: true,
      url: "data:text/javascript,export default function View() {}"
    } : next(id, context);
  }
});

const {
  default: World
} = await import("@/modules/pets/interaction/stage/World");

const {
  default: watchWorld
} = await import("@/modules/pets/interaction/stage/watchWorld");

loader.deregister();

/**
 * 按真实幼年尺寸和起点注册桌宠，记录合成器走位、交给模型的姿势和主进程请求。
 * @param t Node 测试上下文。
 * @returns 调度器、上桌入口、模拟主进程和本次已出现的道具。
 */
function desktop(t) {
  t.mock.timers.enable({
    apis: [
      "Date",
      "setTimeout",
      "setInterval"
    ],
    now: 1000
  });
  t.mock.method(performance, "now", Date.now);
  t.mock.method(Math, "random", () => {
    return 0;
  });
  const screen = Object.assign(new EventTarget(), {
    innerWidth: 1440,
    innerHeight: 900,
    matchMedia: () => {
      return new EventTarget();
    },
    setTimeout,
    clearTimeout,
    setInterval,
    clearInterval
  });

  Object.assign(globalThis, {
    window: screen,
    document: Object.assign(new EventTarget(), {
      querySelector: t.mock.fn()
    })
  });

  const remember = t.mock.fn(() => {
    return Promise.resolve();
  });

  const passive = t.mock.fn(() => {
    return t.mock.fn();
  });

  bridge.connect({
    onPassive: passive,
    onCursor: passive,
    interaction: {
      onIdle: passive,
      remember
    }
  });
  const icons = new Set();

  const world = new World(view => {
    const nodes = view ?? [];

    for (const node of nodes) {
      if (node?.props.icon) {
        icons.add(node.props.icon);
      }
    }
  });

  const stop = watchWorld(world);

  t.after(() => {
    stop();
    bridge.connect();
    delete globalThis.window;
    delete globalThis.document;
  });

  /**
   * 模拟 Walker 首次挂载，并沿用模块的初始站位和默认交互设置。
   * @param kind 上桌的宠物标识。
   * @param settings 可选的档案偏好。
   * @returns 当前宠物实例和已收到的动作。
   */
  function mount(kind, settings) {
    const pet = {
      ...createPet(kind, Date.now()),
      roaming: true,
      ...settings
    };

    const size = petRules.desktopSize(0);

    const position = initialPosition(kind, window.innerWidth, window.innerHeight);

    const cues = [];

    const animate = t.mock.fn(() => {
      return {
        cancel: t.mock.fn()
      };
    });

    const player = {
      kind,
      pet,
      busyUntil: 0,
      gaze: {},
      cues,
      controller: {
        hold: t.mock.fn()
      },
      element: {
        animate,
        dataset: {},
        style: {
          removeProperty: t.mock.fn()
        },
        firstElementChild: {
          animate,
          getAttribute: t.mock.fn()
        },
        getBoundingClientRect: () => {
          return {
            left: position.x * (window.innerWidth - size),
            top: position.y * (window.innerHeight - size),
            width: size,
            height: size
          };
        }
      },
      show: cue => {
        if (cue) {
          cues.push(cue);
        }
      }
    };

    world.players.set(kind, player);
    world.sync(kind, pet, false, false, 0);

    return player;
  }

  return {
    mount,
    world,
    icons,
    remember,
    passive: passive.mock.calls[0].arguments[0]
  };
}

test("默认猫狗从两端跑近、传心、碰鼻并回位，不开启用户手势或写入偏好", t => {
  const {
    mount, world, remember, icons
  } = desktop(t);

  const cat = mount("cat");

  t.mock.timers.tick(66_000);
  assert.equal(world.scene, undefined);
  const dog = mount("dog");

  t.mock.timers.tick(2200);
  assert.equal(world.scene, undefined);
  t.mock.timers.tick(2200);
  assert.equal(world.actors().length, 0);
  assert.equal(cat.cues[0].pose, "run");
  assert.equal(dog.cues[0].pose, "run");
  assert.ok(cat.cues[0].dx > 600 && dog.cues[0].dx < -600);
  assert.equal(cat.cues[0].facing, "right");
  assert.equal(dog.cues[0].facing, "left");
  const [
    , {
      duration
    }
  ] = cat.element.animate.mock.calls[0].arguments;

  assert.ok(duration > 3000 && duration <= 7000);
  t.mock.timers.tick(duration);
  assert.equal(cat.cues.at(-1).gesture, "reach");
  assert.equal(dog.cues.at(-1).effect, "peek");
  t.mock.timers.tick(900);
  assert.equal(dog.cues.at(-1).gesture, "reach");
  assert.ok(icons.has("winged-heart"));
  t.mock.timers.tick(540);
  assert.equal(dog.cues.at(-1).effect, "bounce");
  t.mock.timers.tick(720);
  assert.ok(cat.cues.at(-1).dx > cat.cues[0].dx);
  assert.ok(dog.cues.at(-1).dx < dog.cues[0].dx);
  t.mock.timers.tick(500);
  assert.equal(cat.cues.at(-1).gesture, "reach");
  assert.equal(dog.cues.at(-1).gesture, "reach");
  t.mock.timers.tick(800);
  assert.equal(cat.cues.at(-1).gesture, "wink");
  assert.equal(dog.cues.at(-1).gesture, "wink");
  assert.deepEqual(icons, new Set([
    "winged-heart",
    Sparkles
  ]));
  t.mock.timers.tick(1050);

  for (const player of [
    cat,
    dog
  ]) {
    assert.equal(player.cues.at(-1).pose, "run");
    assert.equal(player.cues.at(-1).dx, 0);
    assert.equal(player.cues.at(-1).dy, 0);
  }

  t.mock.timers.tick(duration + 1000);
  t.mock.timers.tick(400);
  assert.equal(world.scene, undefined);
  assert.equal(cat.controller.hold.mock.calls.at(-1).arguments[0], false);
  assert.equal(dog.controller.hold.mock.calls.at(-1).arguments[0], false);
  assert.deepEqual(world.recentStories, [
    "greet"
  ]);
  t.mock.timers.tick(32_000);
  assert.equal(world.scene, undefined);
  t.mock.timers.tick(6000);
  assert.ok(world.scene?.has("cat") && world.scene.has("dog"));
  assert.deepEqual(world.recentStories, [
    "greet",
    "duet"
  ]);
  assert.equal(remember.mock.callCount(), 0);
});

test("初次同屏就能送礼，礼盒弹出星星饼干，不写入好友记录", t => {
  const {
    mount, world, icons, remember
  } = desktop(t);

  Math.random.mock.mockImplementation(() => {
    return .55;
  });
  mount("cat");
  mount("dog");
  t.mock.timers.tick(4400);
  assert.deepEqual(world.recentStories, [
    "gift"
  ]);
  t.mock.timers.tick(10_000);
  assert.ok(icons.has("gift-box") && icons.has("star-cookie"));
  assert.equal(icons.has("winged-heart"), false);
  assert.equal(remember.mock.callCount(), 0);
});

test("同屏轮换六种开场，之后自动结伴与拖放共用最近五种记录，照顾不占名额", t => {
  const {
    mount, world
  } = desktop(t);

  mount("cat");
  mount("dog");
  const actors = world.actors(undefined, true);

  actors[0].x = 430;
  actors[1].x = 520;
  actors[0].y = actors[1].y;
  const stage = {
    act: t.mock.fn(),
    prop: t.mock.fn()
  };

  const history = world.recentStories;

  for (const name of [
    "greet",
    "duet",
    "butterfly",
    "gift",
    "leapfrog",
    "peekaboo"
  ]) {
    socialize(actors, stage, "welcome", history);
    assert.equal(history.at(-1), name);
  }

  for (let i = 0; i < 16; i++) {
    const previous = [
      ...history
    ];

    socialize(actors, stage, i % 2 ? "visit" : undefined, history);
    assert.equal(history.length, 5);
    assert.ok(!previous.includes(history.at(-1)));
  }

  const before = [
    ...history
  ];

  socialize(actors, stage, {
    kind: "dog",
    action: "feed"
  }, history);
  assert.deepEqual(history, before);
});

test("左右换位、体型悬殊、靠近屏幕上沿时，始终只传递一颗心，在接触点上方停留", t => {
  const {
    mount, world
  } = desktop(t);

  mount("rabbit");
  mount("turtle");
  const [
    a,
    b
  ] = world.actors(undefined, true);

  for (const reverse of [
    false,
    true
  ]) {
    const left = {
      ...a,
      size: 72,
      x: 36,
      y: 36
    };

    const right = {
      ...b,
      size: 170,
      x: 1050,
      y: 85
    };

    const stage = {
      act: t.mock.fn(),
      prop: t.mock.fn()
    };

    const pair = [
      left,
      right
    ];

    socialize(reverse ? pair.toReversed() : pair, stage, "welcome");
    const hearts = stage.prop.mock.calls.filter(call => {
      return call.arguments[0] === "winged-heart";
    });

    assert.equal(hearts.length, 1);
    const [
      , start,
      duration,
      from,
      to, , size,
      via
    ] = hearts[0].arguments;

    const points = [
      from,
      ...via,
      to
    ];

    for (const point of points) {
      assert.ok(point.x >= size / 2 && point.x <= window.innerWidth - size / 2);
      assert.ok(point.y >= size / 4 && point.y <= window.innerHeight - size / 4);
    }

    assert.equal(from.x > to.x, reverse);
    assert.ok(points.some(point => {
      return reverse ? point.x < to.x : point.x > to.x;
    }));
    assert.deepEqual(via.at(-4), to);

    const contact = stage.act.mock.calls.filter(call => {
      return call.arguments[3].gesture === "wink";
    });

    assert.equal(contact.length, 2);

    for (const call of contact) {
      const [
        pet,
        at, , cue
      ] = call.arguments;

      assert.ok(start < at && start + duration > at);
      assert.ok(to.y + size / 4 < pet.y + cue.dy - .5 * pet.size);
    }
  }
});

test("两只均固定在屏幕两端时不移动，保留原地点头回应", t => {
  const {
    mount, icons
  } = desktop(t);

  const fixed = {
    roamingMode: "fixed"
  };

  const cat = mount("cat", fixed);

  const dog = mount("dog", fixed);

  t.mock.timers.tick(4400);
  t.mock.timers.tick(1900);
  assert.deepEqual(icons, new Set([
    Heart,
    Sparkles
  ]));

  const cues = [
    ...cat.cues,
    ...dog.cues
  ];

  for (const cue of cues) {
    assert.equal(cue.dx, 0);
    assert.equal(cue.dy, 0);
  }
});

test("固定在两端的宠物轮流对舞、问候和模仿，轮换耗尽时先恢复最早的一项", t => {
  const {
    mount, world
  } = desktop(t);

  Math.random.mock.mockImplementation(() => {
    return .95;
  });
  mount("snake", {
    roamingMode: "fixed"
  });
  mount("cat", {
    roamingMode: "fixed"
  });
  const actors = world.actors(undefined, true);

  const stage = {
    act: t.mock.fn(),
    prop: t.mock.fn()
  };

  const history = world.recentStories;

  for (const expected of [
    "duet",
    "greet",
    "copy",
    "duet",
    "greet",
    "copy"
  ]) {
    socialize(actors, stage, history.length === 0 ? "welcome" : "visit", history);
    assert.equal(history.at(-1), expected);
  }

  for (const call of stage.act.mock.calls) {
    const cue = call.arguments.at(3);

    assert.equal(cue.dx, 0);
    assert.equal(cue.dy, 0);
  }
});

test("安静、减少动态、未完成加载、菜单、照顾、拖动和右键定位让路，截图中断后按活跃间隔恢复", t => {
  const {
    mount, world, passive
  } = desktop(t);

  const cat = mount("cat");

  const dog = mount("dog");

  world.configure("quiet");
  t.mock.timers.tick(66_000);
  assert.equal(world.scene, undefined);
  world.configure("active");
  world.preference.matches = true;
  t.mock.timers.tick(6600);
  assert.equal(world.scene, undefined);
  world.preference.matches = false;

  for (const [
    target,
    key,
    value
  ] of [
      [
        cat,
        "menu",
        true
      ],
      [
        dog,
        "busyUntil",
        Infinity
      ],
      [
        dog.controller,
        "directed",
        true
      ],
      [
        cat.element.dataset,
        "petGrab",
        "true"
      ],
      [
        cat.element.firstElementChild,
        "getAttribute",
        () => {
          return "true";
        }
      ]
    ]) {
    const previous = target[key];

    target[key] = value;
    t.mock.timers.tick(4400);
    assert.equal(world.scene, undefined);
    target[key] = previous;
  }

  t.mock.timers.tick(2200);
  assert.ok(world.scene?.has("cat") && world.scene.has("dog"));
  passive(true);
  assert.equal(world.scene, undefined);
  assert.equal(cat.controller.hold.mock.calls.at(-1).arguments[0], false);
  passive(false);
  t.mock.timers.tick(14_000);
  assert.equal(world.scene, undefined);
  t.mock.timers.tick(6000);
  assert.ok(world.scene?.has("dog"));
});

test("固定宠物只在原地回应，双方开启时记录一次好友，明确关闭立即停止且不会自动恢复", t => {
  const {
    mount, world, remember
  } = desktop(t);

  const cat = mount("cat", {
    interaction: true,
    roamingMode: "fixed"
  });

  const dog = mount("dog", {
    interaction: true
  });

  t.mock.timers.tick(4400);
  assert.equal(cat.cues[0].dx, 0);
  assert.equal(cat.cues[0].dy, 0);
  assert.ok(dog.cues[0].dx < -1200);
  const friends = remember.mock.calls.filter(call => {
    return call.arguments[1].type === "friend";
  });

  assert.equal(friends.length, 1);
  const off = carePet(dog.pet, "interaction", Date.now());

  assert.equal(off.interaction, false);
  world.sync("dog", off, false, false, 0);
  assert.equal(world.scene, undefined);
  const count = dog.cues.length;

  t.mock.timers.tick(88_000);
  assert.equal(dog.cues.length, count);
  assert.ok(!world.scene?.has("dog"));
});
