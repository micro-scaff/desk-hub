/**
 * 验证好友选择、外部照顾优先级和各类双宠、群体表演的动作时间线。
 */
import {
  Angry,
  Bean,
  CircleAlert,
  Heart,
  Music2,
  Nut,
  Utensils,
  Volleyball,
  Wind
} from "lucide-react";

import assert from "node:assert/strict";
import test from "node:test";

import dragFeedback from "@/modules/pets/interaction/behavior/dragFeedback";
import landingSite from "@/modules/pets/interaction/behavior/landingSite";
import playChase from "@/modules/pets/interaction/behavior/playChase";
import touchdown from "@/modules/pets/interaction/behavior/touchdown";
import performCue from "@/modules/pets/interaction/stage/perform";
import rollPeriod from "@/modules/pets/model/rig/roll/rollPeriod";
import catalog from "@/modules/pets/species/catalog";
import {
  socialize
} from "@/modules/pets/interaction/social";
import choosePair from "@/modules/pets/interaction/social/choosePair";
import chooseStory from "@/modules/pets/interaction/social/chooseStory";

/**
 * 保存全部快照为只读对象，动作不得改写原始坐标及关系。
 * @param kind 图鉴中的物种。
 * @param x 工作区横坐标。
 * @param extra 需要覆盖的参数。
 * @returns 角色快照。
 */
function actor(kind, x, extra = {}) {
  return Object.freeze({
    kind,
    x,
    y: 670,
    size: 100,
    movable: true,
    personality: "clingy",
    friends: Object.freeze({}),
    ...extra
  });
}

/**
 * 在纯数据舞台校验每只宠物的动作衔接、朝向和目标边界。
 * @param actors 候选角色。
 * @param source 可选的照顾或手势来源。
 * @returns 参与者、动作与道具。
 */
function perform(actors, source) {
  const props = [];

  const cues = [];

  const end = new Map();

  const cast = socialize(actors, {

    /**
     * 校验动作时钟和位置并记下结果。
     * @param pet 参与角色。
     * @param at 起始毫秒数。
     * @param duration 持续毫秒数。
     * @param cue 目标动作。
     * @returns {void} 无返回值。
     */
    act(pet, at, duration, cue) {
      assert.notEqual(pet.kind, source?.kind);
      assert.equal(at, end.get(pet.kind) ?? 0);
      assert.ok(duration > 0);
      end.set(pet.kind, at + duration);
      assert.ok(at + duration < 10_000);
      assert.ok([
        "left",
        "right"
      ].includes(cue.facing));

      const radius = pet.size / 2;

      const x = pet.x + cue.dx;

      const y = pet.y + cue.dy;

      assert.ok(x >= radius && x <= window.innerWidth - radius);
      assert.ok(y >= radius && y <= window.innerHeight - radius);

      if (!pet.movable) {
        assert.equal(cue.dx, 0);
        assert.equal(cue.dy, 0);
      }

      cues.push({
        ...cue,
        at,
        x,
        y,
        duration,
        kind: pet.kind
      });
    },

    /**
     * 收集道具的运动轨迹。
     * @param icon 道具图标。
     * @param at 起始毫秒数。
     * @param duration 持续毫秒数。
     * @param from 起点。
     * @param to 落点。
     * @returns {void} 无返回值。
     */
    prop(icon, at, duration, from, to) {
      assert.ok(duration > 0 && at >= 0);
      props.push({
        icon,
        at,
        duration,
        from,
        to
      });
    }
  }, source);

  assert.equal(cast.length, new Set(cast).size);
  assert.deepEqual(new Set(cast.filter(kind => {
    return kind !== source?.kind;
  })), new Set(end.keys()));

  return {
    cast,
    props,
    cues,
    icons: props.map(item => {
      return item.icon;
    })
  };
}

test.beforeEach(() => {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      innerWidth: 1280,
      innerHeight: 720
    }
  });
});
test.afterEach(() => {
  delete globalThis.window;
});

test("没有伙伴、来源缺席或离得太远时不安排动作，已熟悉的邻居更容易被选中", t => {
  const cat = actor("cat", 360);

  const rabbit = actor("rabbit", 460);

  const dog = actor("dog", 260);

  assert.deepEqual(perform([
    cat
  ]).cast, []);
  assert.deepEqual(perform([
    cat,
    actor("duck", 990)
  ]).cast, []);
  assert.deepEqual(perform([
    cat,
    dog
  ], {
    kind: "fox",
    action: "feed"
  }).cast, []);

  t.mock.method(Math, "random", () => {
    return .37;
  });
  assert.equal(choosePair([
    cat,
    rabbit,
    dog
  ], "cat")[1], rabbit);

  const friend = actor("dog", 260, {
    friends: {
      cat: 12
    }
  });

  assert.equal(choosePair([
    cat,
    rabbit,
    friend
  ], "cat")[1], friend);
});

test("抚摸吃醋、喂食围观、结伴休息和伸展接力都不改变触发者正在执行的动作", () => {
  const actors = [
    actor("dog", 560),
    actor("cat", 400)
  ];

  for (const [
    action,
    expected
  ] of [
      [
        "pet",
        "pet"
      ],
      [
        "feed",
        "idle"
      ],
      [
        "rest",
        "rest"
      ],
      [
        "stretch",
        "stretch"
      ]
    ]) {
    const {
      cast, cues, icons
    } = perform(actors, {
      kind: "cat",
      action
    });

    assert.deepEqual(cast, [
      "cat",
      "dog"
    ]);
    assert.ok(cues.some(cue => {
      return cue.pose === expected;
    }));

    if (action === "pet") {
      assert.deepEqual(icons, [
        Angry,
        Heart
      ]);
    } else if (action === "feed") {
      assert.deepEqual(icons, [
        Utensils
      ]);
      assert.equal(cues.some(cue => {
        return cue.pose === "feed";
      }), false);
    }
  }
});

test("十二种通用双宠互动都有各自的动作时间线，并保留性格权重", t => {
  const a = actor("fox", 440);

  const b = actor("rabbit", 550);

  const expected = [
    "greet",
    "copy",
    "nap",
    "tag",
    "parade",
    "flop",
    "ball",
    "duet",
    "butterfly",
    "gift",
    "leapfrog",
    "peekaboo"
  ];

  let n = 0;

  t.mock.method(Math, "random", () => {
    return n;
  });

  const signatures = new Set();

  for (const [
    i,
    story
  ] of expected.entries()) {

    // 两只黏人的宠物各多两次抽到问候的机会。
    n = (i + .1) / (expected.length + 4);
    assert.equal(chooseStory(a, b)[0], story);

    const {
      cues, props
    } = perform([
      a,
      b
    ]);

    signatures.add(JSON.stringify(cues.map(cue => {
      return [
        cue.pose,
        cue.effect
      ];
    })));

    if (story === "ball") {
      assert.ok(props.every(prop => {
        return prop.icon === Volleyball;
      }));

      assert.ok(props.length >= 4);

      for (let j = 1; j < props.length; j++) {
        const prop = props[j];

        const prior = props[j - 1];

        assert.deepEqual(prior.to, prop.from);
        assert.equal(prior.at + prior.duration, prop.at);
      }
    }
  }

  assert.equal(signatures.size, expected.length);
  n = .95;
  assert.equal(chooseStory(a, b)[0], "greet");
  assert.equal(chooseStory(a, actor("rabbit", 550, {
    personality: "lazy"
  }))[0], "nap");
});

/**
 * 检查搭车、环绕和滑过时的相对位置。
 * @param story 彩蛋名称。
 * @param a 主角。
 * @param b 配角。
 * @param cues 动作列表。
 * @param icons 道具图标。
 * @returns {void} 无返回值。
 */
function checkTravel(story, a, b, cues, icons) {
  switch (story) {
    case "ride": {
      const [
        carrier,
        rider
      ] = cues.filter(cue => {
        return cue.duration === 1850;
      });

      assert.equal(carrier.at, rider.at);
      assert.equal(rider.front, true);
      assert.ok(rider.y < carrier.y);
      assert.ok(Math.abs(rider.x - carrier.x) < 20);

      break;
    }
    case "orbit": {
      assert.ok(cues.some(cue => {
        return cue.kind === b.kind && cue.x < a.x;
      }));
      assert.ok(cues.some(cue => {
        return cue.kind === b.kind && cue.x > a.x;
      }));

      break;
    }
    case "slide": {
      assert.ok(icons.includes(CircleAlert));
      assert.ok(cues.some(cue => {
        return cue.kind === a.kind && cue.x > b.x;
      }));

      break;
    }
    default:
  }
}

test("七组彩蛋及搭便车按物种分配角色，无论领养顺序都能触发", t => {
  t.mock.method(Math, "random", () => {
    return 0;
  });

  for (const [
    story,
    first,
    second,
    icon
  ] of [
      [
        "fetch",
        "dog",
        "cat",
        Volleyball
      ],
      [
        "waddle",
        "duck",
        "chick",
        Music2
      ],
      [
        "orbit",
        "capybara",
        "rabbit"
      ],
      [
        "chestnut",
        "squirrel",
        "hedgehog",
        Nut
      ],
      [
        "slide",
        "penguin",
        "turtle",
        Wind
      ],
      [
        "echo",
        "fox",
        "parrot",
        Music2
      ],
      [
        "seed",
        "hamster",
        "chick",
        Bean
      ],
      [
        "ride",
        "turtle",
        "hamster",
        Heart
      ]
    ]) {
    const a = actor(first, 420);

    const b = actor(second, 534);

    for (const pair of [
      [
        a,
        b
      ],
      [
        b,
        a
      ]
    ]) {
      assert.deepEqual(chooseStory(...pair), [
        story,
        a,
        b
      ]);

      const {
        cast, icons, cues
      } = perform(pair);

      assert.deepEqual(cast, [
        first,
        second
      ]);

      if (icon) {
        assert.ok(icons.includes(icon));
      }

      checkTravel(story, a, b, cues, icons);
    }
  }
});

test("排队按方向错峰起步，模仿最多四只，固定角色只在原地响应", t => {
  const actors = [
    actor("fox", 400),
    actor("rabbit", 490),
    actor("dog", 306),
    actor("duck", 267),
    actor("snake", 640),
    actor("parrot", 414, {
      movable: false
    })
  ];

  let draw = 0;

  t.mock.method(Math, "random", () => {
    draw++;

    return draw === 2 ? 4.25 / 16 : 0;
  });
  const queue = perform(actors);

  assert.equal(queue.cast.length, 4);
  assert.equal(queue.cast.includes("parrot"), false);
  assert.ok(queue.icons.includes(Music2));
  const copy = perform(actors, {
    kind: "fox",
    action: "stretch"
  });

  assert.equal(copy.cast.length, 4);
  assert.ok(copy.cast.includes("parrot"));
  assert.deepEqual(copy.cues.filter(cue => {
    return cue.pose === "stretch";
  }).map(cue => {
    return cue.at;
  }), [
    580,
    1160,
    1740
  ]);
});

test("极窄工作区、大小不同以及固定位置组合都没有越界、重叠时钟或非法移动", t => {
  Object.defineProperty(window, "innerWidth", {
    value: 320
  });

  let sample = 0;

  t.mock.method(Math, "random", () => {
    return sample;
  });

  for (const movable of [
    true,
    false
  ]) {
    for (let i = 0; i < 60; i++) {
      sample = i / 60;
      perform([
        actor("turtle", 220, {
          size: 200,
          y: 500,
          movable
        }),
        actor("chick", 135, {
          size: 74,
          y: 580
        })
      ]);
      perform([
        actor("cat", 100, {
          size: 192,
          y: 200,
          movable
        }),
        actor("dog", 240, {
          size: 104,
          y: 132,
          movable
        })
      ]);
    }
  }
});

/**
 * 用模拟时钟重放用户抓取和接近宠物的时机，不需要系统指针或 Electron 窗口。
 * @param t 测试上下文。
 * @returns 用于推进抓取、演出和指针采样的测试环境。
 */
function fixture(t) {
  t.mock.timers.enable({
    apis: [
      "setTimeout",
      "Date"
    ],
    now: 1000
  });
  t.mock.method(performance, "now", () => {
    return Date.now();
  });
  const cues = [];

  const scene = {
    after: (ms, task) => {
      return setTimeout(task, ms);
    },
    keep: t.mock.fn(),
    prop: t.mock.fn(),
    act: (pet, at, duration, cue) => {
      cues.push({
        kind: pet.kind,
        at,
        duration,
        ...cue
      });
    },
    stop: t.mock.fn()
  };

  const player = {
    kind: "fox",
    pet: {
      interaction: true,
      createdAt: 1
    },
    show: t.mock.fn(),
    element: {
      getBoundingClientRect: () => {
        return {
          left: 370,
          top: 620,
          width: 100,
          height: 100
        };
      },
      style: {
        setProperty: t.mock.fn(),
        removeProperty: t.mock.fn()
      }
    }
  };

  const actors = [
    actor("dog", 1010),
    actor("fox", 420),
    actor("rabbit", 520),
    actor("duck", 545)
  ];

  const events = [];

  const world = {
    scene,
    players: new Map([
      [
        player.kind,
        player
      ]
    ]),
    actors: () => {
      return actors;
    },
    preference: {
      matches: false
    },
    begin: () => {
      return scene;
    },
    frequency: "natural",
    free: () => {
      return true;
    },
    remember: (kind, event) => {
      events.push({
        kind,
        ...event
      });
    }
  };

  const drag = dragFeedback(world, player);

  return {
    scene,
    world,
    actors,
    drag,
    events,
    cues
  };
}

test("落地时给重叠伙伴留出点击空间，避开屏幕边缘、其他宠物和固定位置", () => {
  const cat = actor("cat", 50);

  const dog = actor("dog", 60);

  const rabbit = actor("rabbit", 150);

  const occupants = [
    cat,
    dog
  ];

  assert.deepEqual(landingSite(dog, occupants), actor("dog", 150));
  occupants.push(rabbit);
  assert.deepEqual(landingSite(dog, occupants), actor("dog", 60, {
    y: 570
  }));
  const fixed = actor("dog", 60, {
    movable: false
  });

  assert.equal(landingSite(fixed, occupants), fixed);
  const distant = actor("dog", 280);

  assert.equal(landingSite(distant, occupants), distant);
  occupants.push(actor("duck", 50, {
    y: 570
  }));
  assert.equal(landingSite(dog, occupants), dog);
});

test("普通拖放等待落地后，只让被放下的宠物与最近伙伴相遇，记录一次好友关系", t => {
  const {
    drag, cues, events
  } = fixture(t);

  drag.move({
    x: 420,
    y: 670
  }, true);
  drag.end(true, true);
  t.mock.timers.tick(970);
  assert.equal(cues.length, 1);
  assert.equal(cues[0].effect, "squash");
  assert.equal(events[0].type, "nest");
  t.mock.timers.tick(100);
  assert.deepEqual(new Set(cues.map(cue => {
    return cue.kind;
  })), new Set([
    "fox",
    "rabbit"
  ]));
  assert.deepEqual(events.slice(1), [
    {
      kind: "fox",
      type: "friend",
      friend: "rabbit"
    }
  ]);
});

test("快速松手保留翻滚；等待时出现提醒、取消抓取、安静和减少动画均不会额外触发社交", t => {
  const {
    world, drag, cues, events
  } = fixture(t);

  drag.move({
    x: 210,
    y: 670
  }, true);
  drag.move({
    x: 420,
    y: 670
  }, false);
  drag.end(true, true);
  t.mock.timers.tick(1160);
  assert.equal(cues[0].action, "roll");
  assert.equal(cues[0].effect, undefined);
  assert.equal(cues[1].at, cues[0].duration);
  assert.equal(cues[1].pose, "idle");
  assert.equal(events.length, 1);
  world.blocked = true;
  t.mock.timers.tick(cues[0].duration);
  world.blocked = false;
  drag.move({
    x: 420,
    y: 670
  }, true);
  drag.end(true, false);
  assert.equal(events.length, 1);
  world.frequency = "quiet";
  drag.move({
    x: 420,
    y: 670
  }, true);
  drag.end(true, true);
  t.mock.timers.tick(1800);
  world.frequency = "active";
  world.preference.matches = true;
  drag.move({
    x: 420,
    y: 670
  }, true);
  drag.end(true, true);
  t.mock.timers.tick(1800);
  assert.deepEqual(events.map(event => {
    return event.type;
  }), [
    "nest",
    "nest",
    "nest"
  ]);
});

test("画出弧线优先复刻，松手后伙伴按顺序跟随，不再重复触发相遇", t => {
  const {
    drag, events, cues
  } = fixture(t);

  for (let step = 0; step <= 12; step++) {
    const angle = step * Math.PI / 6;

    drag.move({
      x: 360 + 60 * Math.cos(angle),
      y: 630 + 60 * Math.sin(angle)
    }, step === 0);
    t.mock.timers.tick(60);
  }

  drag.end(true, true);
  t.mock.timers.tick(1600);
  const steps = cues.filter(cue => {
    return cue.pose === "run";
  });

  assert.equal(steps.length, 24);
  assert.equal(steps[0].kind, "fox");
  assert.equal(steps[12].kind, "rabbit");
  assert.ok(steps[0].at < steps[12].at);
  assert.equal(events.length, 1);
});

test("木头人第一次被发现就装睡，鼠标移开后偷看，第二次接近翻身认输", t => {
  const {
    scene, cues
  } = fixture(t);

  const pet = actor("cat", 480);

  playChase(scene, pet, "statue", {
    x: 700,
    y: 670
  });
  t.mock.timers.tick(460);
  scene.track({
    x: 620,
    y: 670
  });
  assert.equal(cues.at(-1).pose, "rest");
  t.mock.timers.tick(810);
  scene.track({
    x: 620,
    y: 670
  });
  assert.equal(cues.at(-1).pose, "rest");
  scene.track({
    x: 710,
    y: 670
  });
  assert.equal(cues.at(-1).gesture, "wink");
  t.mock.timers.tick(570);
  scene.track({
    x: 580,
    y: 670
  });
  assert.equal(cues.at(-2).effect, "flip");
  assert.equal(scene.track, undefined);
  t.mock.timers.tick(2200);
  assert.equal(scene.stop.mock.callCount(), 1);
});

for (const mode of [
  "hide",
  "shadow"
]) {
  test(`${mode} 每次需在新的落点抓到宠物，固定角色不会因指针静止而自行获胜`, t => {
    const {
      scene, cues
    } = fixture(t);

    const pet = actor("dog", 420);

    playChase(scene, pet, mode, {
      x: 510,
      y: 670
    });
    t.mock.timers.tick(460);
    const rounds = mode === "hide" ? 2 : 3;

    for (let i = 0; i < rounds; i++) {
      t.mock.timers.tick(1100);
      const {
        dx, dy = 0
      } = cues.at(-1);

      scene.track({
        x: pet.x + dx,
        y: pet.y + dy
      });
    }

    assert.equal(scene.track, undefined);
    t.mock.timers.tick(2200);
    const fixed = {
      ...scene
    };

    playChase(fixed, {
      ...pet,
      movable: false
    }, mode, pet);
    t.mock.timers.tick(460);

    for (let i = 0; i < 5; i++) {
      t.mock.timers.tick(1150);
      fixed.track(pet);
    }

    assert.equal(typeof fixed.track, "function");
    t.mock.timers.tick(6000);
    assert.equal(fixed.track, undefined);
  });
}

test("快速落地按当前试放年龄完成一周，左右避让只经模型镜像，中断后交还漫游", t => {
  const {
    scene, world, cues
  } = fixture(t);

  for (const kind of Object.keys(catalog)) {
    const pet = actor(kind, 420);

    if (kind === "cat") {
      world.players.set(kind, {
        stage: 1
      });
      assert.equal(touchdown(world, scene, pet, pet, 2), 580);
      assert.equal(cues.at(-1).effect, "roll");
      assert.equal(cues.at(-1).action, undefined);

      continue;
    }

    for (const stage of [
      0,
      1,
      2
    ]) {
      world.players.set(kind, {
        stage
      });
      const release = {
        ...pet,
        x: stage ? 460 : 380
      };

      cues.length = 0;
      const duration = touchdown(world, scene, pet, release, 2);

      assert.equal(duration, Math.round(rollPeriod(kind, stage) * 1000));
      assert.equal(cues[1].at, duration);
      assert.equal(cues[1].pose, "idle");
      const animate = t.mock.fn();

      const hold = t.mock.fn();

      const show = t.mock.fn();

      const member = performCue({
        show,
        controller: {
          hold
        },
        element: {
          firstElementChild: {
            animate
          },
          style: {
            removeProperty: t.mock.fn()
          },
          animate: t.mock.fn(),
          getBoundingClientRect: t.mock.fn()
        }
      }, pet, false);

      member.play(cues[0], duration);
      const [
        input
      ] = show.mock.calls[0].arguments;

      assert.equal(input.action, "roll");
      assert.equal(input.facing, stage ? "left" : "right");
      assert.equal(animate.mock.callCount(), 0);
      member.stop();
      assert.equal(show.mock.calls.at(-1).arguments.length, 0);
      assert.equal(hold.mock.calls[0].arguments[0], true);
      assert.equal(hold.mock.calls.at(-1).arguments[0], false);
    }
  }

  const fox = actor("fox", 420);

  touchdown(world, scene, fox, fox, .8);
  assert.equal(cues.at(-1).effect, "bounce");
  world.preference.matches = true;
  touchdown(world, scene, fox, fox, 2);
  assert.equal(cues.at(-1).action, undefined);
  assert.equal(cues.at(-1).effect, undefined);
});
