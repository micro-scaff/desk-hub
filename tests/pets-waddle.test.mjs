import assert from "node:assert/strict";
import test from "node:test";

import actor from "@/modules/pets/animation/actor";

import inspectControl from "./helpers/inspectControl.mjs";

const stages = [
  0,
  1,
  2
];

const meals = {
  duck: {
    description: "小鸭扁喙左右扫过水碗，捞起玉米再吞咽",
    dips: [
      0,
      .17,
      .34
    ],
    lifts: [
      .52,
      .7
    ],
    swallow: 1.18
  },
  chick: {
    description: "小鸡连续啄取四粒谷物，抬头后喙边没有残留",
    dips: [
      0,
      .36,
      .72,
      1.08
    ],
    lifts: [
      .11,
      .47,
      .83,
      1.19
    ],
    swallow: 1.46
  },
  penguin: {
    description: "企鹅从冰盘叼鱼，向上抛起再张嘴接住",
    dips: [
      0,
      .1
    ],
    lifts: [
      .4,
      1.19
    ],
    swallow: 1.62
  }
};

const games = {
  duck: {
    description: "小鸭用翅膀拍破泡泡，泡膜消失后水花散开",
    toy: "Bubble",
    contact: [
      .46,
      .54,
      .6
    ],
    separate: [
      .1,
      .95
    ],
    effect: "Spray",
    impact: .72
  },
  chick: {
    description: "小鸡蹦起探喙碰到蝴蝶，落地时蝴蝶飞走",
    toy: "Butterfly",
    contact: [
      .46,
      .5,
      .54
    ],
    separate: [
      .12,
      .87
    ]
  },
  penguin: {
    description: "企鹅伏在冰面顶起雪团，雪沫和雪团不遮眼睛",
    toy: "Snowball",
    contact: [
      .82,
      .84,
      .88
    ],
    separate: [
      .17,
      .95,
      1.2
    ],
    effect: "Powder",
    impact: 1.08
  }
};

for (const [
  kind,
  meal
] of Object.entries(meals)) {
  test(meal.description, async () => {
    const {
      sample, mask, layers
    } = await inspectControl(kind);

    const beak = () => {
      return mask("Nose_Bill", "Nose_Jaw", "Gape");
    };

    assert.ok(layers.get("Treat").offset < layers.get("Nose_Bill").offset);
    assert.ok(layers.get("Nose_Bill").offset < layers.get("Bite").offset);

    for (const stage of stages) {
      const positions = [];

      for (const t of meal.dips) {
        sample(stage, "feed", t);
        const overlap = beak().intersection(mask("Treat"));

        // 只接受食盘开口内的命中，避免误把盘底或阴影当作接触。
        assert.ok([
          ...overlap
        ].some(i => {
          return Math.abs(i % 256 - 130) < 35 && Math.abs(Math.floor(i / 256) - 216) < 9;
        }), [
          kind,
          stage,
          t
        ].join(" "));
        positions.push(Math.min(...[
          ...beak()
        ].map(i => {
          return i % 256;
        })));
      }

      if (kind === "duck") {
        assert.ok(Math.max(...positions) - Math.min(...positions) > 15);
      }

      for (const t of meal.lifts) {
        sample(stage, "feed", t);
        assert.ok(!mask("Bite").isDisjointFrom(beak()));
        assert.ok(beak().isDisjointFrom(mask("Treat")));
      }

      if (kind === "penguin") {
        sample(stage, "feed", .83);
        const fish = mask("Bite");

        assert.ok(fish.size > 0);
        assert.ok(Math.max(...fish) < Math.min(...beak()));
        assert.ok(fish.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));
      }

      sample(stage, "feed", meal.swallow);
      assert.equal(mask("Bite").size, 0);
      assert.ok(beak().isDisjointFrom(mask("Treat")));
    }
  });

  const game = games[kind];

  test(game.description, async () => {
    const {
      sample, mask
    } = await inspectControl(kind);

    for (const stage of stages) {
      for (const t of [
        ...game.contact,
        ...game.separate
      ]) {
        sample(stage, "play", t);
        const target = kind === "duck" ? mask("Tip_WingR", "QuillR") : mask("Nose_Bill", "Nose_Jaw", "Gape");

        const toy = mask(game.toy);

        assert.ok(toy.size > 0);
        assert.equal(!target.isDisjointFrom(toy), game.contact.includes(t), [
          kind,
          stage,
          t
        ].join(" "));
        assert.ok(toy.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));
      }

      if (game.effect) {
        sample(stage, "play", game.impact);
        const spray = mask(game.effect);

        assert.ok(spray.size > 0);
        assert.ok(spray.isDisjointFrom(mask("Eyes_IrisL", "Eyes_IrisR")));

        if (kind === "duck") {
          assert.equal(mask("Bubble").size, 0);
        }
      }
    }
  });
}

test("小鸭交替撑地，小鸡同时离地蹦跳，两者都按桌面路程推进", () => {
  for (const kind of [
    "duck",
    "chick"
  ]) {
    let phase = 0;

    const {
      advance
    } = actor();

    const input = {
      kind,
      stage: 0,
      scene: "desktop",
      pose: "run",
      gait: {
        period: 450,
        phase: () => {
          return phase;
        }
      }
    };

    let air = false;

    for (let i = 0;i < 72;i++) {
      phase = i * Math.PI / 36;
      const frame = advance(input, .03);

      const next = advance(input, .17);

      assert.equal(frame.ParamJump, next.ParamJump);
      assert.equal(frame.ParamStepL, next.ParamStepL);

      if (frame.ParamJump < -10) {
        air = true;
        assert.ok(frame.ParamLiftL > 0 && frame.ParamLiftR > 0);
      }

      if (kind === "duck") {
        assert.equal(Math.min(frame.ParamLiftL, frame.ParamLiftR), 0);
      }
    }

    assert.equal(air, kind === "chick");
  }
});

test("企鹅的踏步、腹滑、起身只跟随路线进度，滑行时双脚收起", () => {
  const {
    advance
  } = actor();

  let phase = 0;

  const input = {
    kind: "penguin",
    stage: 1,
    scene: "desktop",
    pose: "run",
    gait: {
      period: 620,
      phase: () => {
        return phase;
      }
    }
  };

  const walk = advance(input, 0);

  assert.equal(walk.ParamSlide, 0);
  assert.equal(Math.min(walk.ParamLiftL, walk.ParamLiftR), 0);
  phase = 3 * Math.PI;
  const glide = advance(input, .03);

  assert.ok(glide.ParamSlide > .95);
  assert.ok(glide.ParamHeadY > walk.ParamHeadY + 40);
  assert.ok(Math.min(glide.ParamLiftL, glide.ParamLiftR) > 10);
  assert.deepEqual(advance({
    ...input,
    paused: true
  }, 1.2), glide);
  const hold = advance(input, 1.6);

  assert.equal(hold.ParamSlide, glide.ParamSlide);
  assert.equal(hold.ParamLiftL, glide.ParamLiftL);
  phase = 5 * Math.PI;
  const up = advance(input, .04);

  assert.equal(up.ParamSlide, 0);
  assert.equal(Math.min(up.ParamLiftL, up.ParamLiftR), 0);
});

test("企鹅滑行时胸腹转向地面，头向前探，两脚留在身后", async () => {
  const {
    sample, mask
  } = await inspectControl("penguin");

  const top = pixels => {
    return Math.floor(Math.min(...pixels) / 256);
  };

  for (const stage of stages) {
    sample(stage, "run", 0);
    const chest = top(mask("Belly_Tummy"));

    const head = top(mask("Base_Head"));

    sample(stage, "run", 2.1);
    assert.ok(top(mask("Belly_Tummy")) > chest + 45);
    const face = mask("Base_Head");

    assert.ok(top(face) > head + 40);
    const front = Math.min(...[
      ...face
    ].map(i => {
      return i % 256;
    }));

    for (const id of [
      "Paws_FootL",
      "Paws_FootR"
    ]) {
      const foot = mask(id);

      assert.ok(foot.size > 0);
      assert.ok([
        ...foot
      ].every(i => {
        return i % 256 < front;
      }));
    }
  }
});
