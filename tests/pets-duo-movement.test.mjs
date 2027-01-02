/** 检查两场双宠游戏的落点、净空、遮挡顺序、交接时机和真实图集的地面投影。 */
import {
  CircleHelp,
  EyeOff,
  Sparkles,
  Wind
} from "lucide-react";

import assert from "node:assert/strict";
import test from "node:test";

import Performer from "@/modules/pets/interaction/social/Performer";
import leapfrog from "@/modules/pets/interaction/social/leapfrog";
import peekaboo from "@/modules/pets/interaction/social/peekaboo";
import createCharacter from "@/modules/pets/model/rig/createCharacter";
import createRig from "@/modules/pets/model/rig/createRig";

import petAtlas from "./helpers/petAtlas.mjs";

/**
 * 从两侧屏幕上沿或下沿出发，保留真实演出时钟和坐标限制。
 * @param story 双宠剧情函数。
 * @param reverse 是否对调左右起点。
 * @param sizes 两只宠物的实际宽度，单位像素。
 * @param width 工作区宽度。
 * @param height 工作区高度。
 * @returns 每只宠物收到的连续动作及道具。
 */
function play(story, reverse, sizes, width = 1280, height = 720) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      innerWidth: width,
      innerHeight: height
    }
  });

  const icons = [];

  const stage = {
    act: (actor, at, duration, cue) => {
      const previous = actor.frames.at(-1) ?? actor;

      const x = actor.x + cue.dx;

      const y = actor.y + cue.dy;

      assert.equal(at, previous.end);
      assert.ok(duration > 0);
      assert.ok(x >= actor.size / 2 - .001 && x <= width - actor.size / 2 + .001);
      assert.ok(y >= actor.size / 2 - .001 && y <= height - actor.size / 2 + .001);
      actor.frames.push({
        ...cue,
        at,
        end: at + duration,
        x,
        y,
        fromX: previous.x,
        fromY: previous.y
      });
    },
    prop: (icon, at, duration, from, to, color, size) => {
      assert.ok(duration > 0 && at >= 0);
      assert.ok(color);

      for (const point of [
        from,
        to
      ]) {
        assert.ok(point.x >= size / 2 && point.x <= width - size / 2);
        assert.ok(point.y >= size / 2 && point.y <= height - size / 2);
      }

      icons.push(icon);
    }
  };

  const pair = sizes.map((size, i) => {
    return new Performer(stage, {
      kind: i ? "dog" : "cat",
      movable: true,
      size,
      x: Boolean(i) === reverse ? size / 2 : width - size / 2,
      y: reverse ? height - size / 2 : size / 2,
      frames: [],
      end: 0
    });
  });

  const [
    a,
    b
  ] = pair;

  story(a, b);
  assert.equal(a.time, b.time);
  assert.equal(a.direction, reverse ? -1 : 1);
  assert.equal(a.direction, -b.direction);
  assert.equal(Math.sign(b.x - a.x), a.direction);

  return {
    pair,
    icons
  };
}

test.afterEach(() => {
  delete globalThis.window;
});

for (const reverse of [
  false,
  true
]) {
  const side = reverse ? "右" : "左";

  test(`从${side}侧开始轮流跃过伙伴，体型悬殊时整段弧线也不穿过俯身的一方`, () => {
    const {
      pair, icons
    } = play(leapfrog, reverse, [
      69,
      214
    ]);

    assert.deepEqual(icons, [
      Wind,
      Wind,
      Sparkles
    ]);

    for (const jumper of pair) {
      const other = jumper === pair[0] ? pair[1] : pair[0];

      const flight = jumper.actor.frames.filter(frame => {
        return frame.front && frame.pose === "run";
      });

      const [
        start
      ] = flight;

      const end = flight.at(-1);

      const resting = other.actor.frames.find(frame => {
        return frame.pose === "rest" && frame.at <= start.at && frame.end >= end.end;
      });

      assert.ok(resting);
      assert.equal(resting.airborne, undefined);
      assert.equal(start.fromY, end.y);
      assert.ok((start.fromX - resting.x) * (end.x - resting.x) < 0);
      assert.ok(jumper.actor.frames.some(frame => {
        return frame.at === end.end && frame.effect === "squash" && frame.airborne === undefined;
      }));

      for (const frame of flight) {
        assert.equal(frame.airborne, true);

        for (let i = 0; i <= 20; i++) {
          const x = frame.fromX + (frame.x - frame.fromX) * i / 20;

          const y = frame.fromY + (frame.y - frame.fromY) * i / 20;

          if (Math.abs(x - resting.x) < (jumper.size + other.size) / 2) {
            assert.ok(y + jumper.size / 2 < resting.y - other.size / 2);
          }
        }
      }
    }
  });

  test(`从${side}侧开始躲猫猫，寻找者闭眼，藏身者在后景探头，两次换位后回到原队形`, () => {
    const {
      pair, icons
    } = play(peekaboo, reverse, [
      182,
      72
    ]);

    assert.deepEqual(icons, [
      EyeOff,
      CircleHelp,
      Sparkles,
      EyeOff,
      CircleHelp,
      Sparkles
    ]);

    for (const hider of pair) {
      const other = hider === pair[0] ? pair[1] : pair[0];

      const {
        frames
      } = hider.actor;

      const hidden = frames.find(frame => {
        return frame.pose === "rest" && !frame.front;
      });

      const seeker = other.actor.frames.find(frame => {
        return frame.at === hidden.at;
      });

      assert.equal(seeker.front, true);
      assert.equal(seeker.effect, "peek");
      assert.equal(seeker.x, hidden.x);
      assert.ok(other.actor.frames.some(frame => {
        return frame.pose === "rest" && frame.front && frame.end === hidden.at;
      }));
      assert.ok(frames.some(frame => {
        return frame.at === hidden.end && frame.effect === "peek" && frame.x !== hidden.x;
      }));
      assert.ok(frames.every(frame => {
        return frame.y === frames[0].y;
      }));
      assert.equal(frames[0].x, hider.x);
    }
  });
}

test("狭窄工作区不强行穿越伙伴，两个角色仍然交替回应", () => {
  for (const story of [
    leapfrog,
    peekaboo
  ]) {
    const {
      pair
    } = play(story, true, [
      180,
      124
    ], 320, 210);

    for (const pet of pair) {
      const {
        frames
      } = pet.actor;

      assert.ok(frames.every(frame => {
        return frame.x === frames[0].x;
      }));
      assert.ok(frames.some(frame => {
        return frame.pose === "rest";
      }));

      for (const frame of frames) {
        const lifted = frame.y < frames[0].y || frame.fromY < frames[0].y;

        assert.equal(Boolean(frame.airborne), lifted);
      }
    }
  }
});

for (const kind of [
  "cat",
  "dog",
  "snake"
]) {
  test(`${kind} 腾空只隐藏地面投影，落地后各顶点恢复当前步态的透明度`, () => {
    const {
      atlas
    } = petAtlas(kind);

    const {
      ranges
    } = createRig(kind, atlas);

    const actor = createCharacter(kind, 1, atlas);

    const ground = createCharacter(kind, 1, atlas);

    const shadows = new Set(kind === "cat" ? [
      "shade",
      "FLShade",
      "FRShade",
      "HLShade",
      "HRShade"
    ] : [
      "Shadow"
    ]);

    const hidden = new Set();

    const input = {
      kind,
      stage: 1,
      pose: "run",
      scene: "desktop"
    };

    // 猫的四爪轮流接地，跟随同一步态的对照角色检查每一处实际出现的投影。
    for (let i = 0; i < 14; i++) {
      const flying = i > 0 && i < 13;

      ground.advance(input, .08);
      actor.advance(flying ? {
        ...input,
        airborne: true
      } : input, .08);

      for (const {
        id, offset, count
      } of ranges) {
        const hide = flying && shadows.has(id);

        for (let vertex = offset; vertex < offset + count; vertex++) {
          const index = vertex * 8 + 7;

          const alpha = ground.vertices[index];

          if (hide && alpha > 0) {
            hidden.add(id);
          }

          assert.equal(actor.vertices[index], hide ? 0 : alpha, id);
        }
      }
    }

    assert.deepEqual(hidden, shadows);
  });
}
