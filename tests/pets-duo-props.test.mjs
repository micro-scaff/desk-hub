/** 直接排演送礼和追蝶，核对双方动作与道具的同一条时间线。 */
import assert from "node:assert/strict";
import test from "node:test";

import Performer from "@/modules/pets/interaction/social/Performer";
import butterfly from "@/modules/pets/interaction/social/butterfly";
import gift from "@/modules/pets/interaction/social/gift";

test.beforeEach(t => {
  Object.assign(globalThis, {
    window: {
      innerWidth: 800,
      innerHeight: 800
    }
  });
  t.after(() => {
    delete globalThis.window;
  });
});

/**
 * 只记录舞台命令，保留真实的角色定位、相遇走位和表演时钟。
 * @param t Node 测试上下文。
 * @param story 待验证的双宠故事。
 * @param options 左右两侧的尺寸、固定位置和角色出场顺序。
 * @returns 完成排练的角色、分角色的动作及完整道具轨迹。
 */
function rehearse(t, story, options = {}) {
  const {
    left = 69, right = 170, fixed, reverse, top
  } = options;

  const stage = {
    act: t.mock.fn(),
    prop: t.mock.fn()
  };

  const pair = [
    new Performer(stage, {
      kind: "cat",
      x: left / 2,
      y: top ? left / 2 : window.innerHeight - left / 2,
      size: left,
      movable: fixed !== "left"
    }),
    new Performer(stage, {
      kind: "dog",
      x: window.innerWidth - right / 2,
      y: top ? right / 2 : window.innerHeight - right / 2,
      size: right,
      movable: fixed !== "right"
    })
  ];

  if (reverse) {
    pair.reverse();
  }

  story(...pair);
  assert.equal(pair[0].time, pair[1].time);
  const actions = pair.map(pet => {
    const cues = [];

    let time = 0;

    for (const call of stage.act.mock.calls) {
      const [
        actor,
        at,
        duration,
        cue
      ] = call.arguments;

      if (actor === pet.actor) {
        assert.equal(at, time);
        time += duration;
        cues.push({
          ...cue,
          at,
          end: time
        });

        if (pet.fixed) {
          assert.equal(cue.dx, 0);
          assert.equal(cue.dy, 0);
        }
      }
    }

    assert.equal(time, pet.time);

    return cues;
  });

  const props = stage.prop.mock.calls.map(call => {
    const [
      icon,
      at,
      duration,
      from,
      to, , size,
      via
    ] = call.arguments;

    const path = [
      from,
      ...via,
      to
    ];

    const margin = size * (icon === "blue-butterfly" ? .66 : .58);

    for (const point of path) {
      assert.ok(point.x >= margin && point.x <= window.innerWidth - margin);
      assert.ok(point.y >= margin && point.y <= window.innerHeight - margin);
    }

    assert.ok(at + duration <= pair[0].time);

    return {
      icon,
      at,
      end: at + duration,
      beat: duration / (path.length - 1),
      path,
      from,
      to,
      size
    };
  });

  return {
    pair,
    actions,
    props
  };
}

test("一只递出礼盒，另一只接住并摇晃，星形饼干从盒内弹起后落回掌心", t => {
  for (const reverse of [
    false,
    true
  ]) {
    const {
      actions, props
    } = rehearse(t, gift, {
      reverse
    });

    const [
      box,
      star
    ] = props;

    assert.equal(props.length, 2);
    assert.equal(box.icon, "gift-box");
    assert.equal(star.icon, "star-cookie");
    assert.equal(box.from.x > box.to.x, reverse);
    assert.equal(actions[0][1].gesture, "reach");
    const shake = actions[1].find(cue => {
      return cue.effect === "shake";
    });

    const start = (shake.at - box.at) / box.beat;

    assert.deepEqual(box.path[start], box.to);
    const offsets = box.path.slice(start + 1, -1).map(point => {
      return Math.sign(point.x - box.to.x);
    });

    assert.ok(offsets.length >= 3);
    assert.ok(offsets.every((value, index) => {
      return value !== 0 && (!index || value === -offsets[index - 1]);
    }));
    assert.equal(shake.end, star.at);
    assert.equal(box.end - star.at, 150);
    assert.deepEqual(star.from, box.path.at(-2));
    assert.deepEqual(star.to, box.to);
    assert.ok(star.path.some(point => {
      return point.y < box.to.y - box.size;
    }));

    for (const cues of actions) {
      assert.ok(cues.some(cue => {
        return cue.at >= star.at && cue.pose === "pet" && cue.gesture === "wink";
      }));
    }
  }
});

test("同一只蝴蝶依次停在两只宠物的头顶，双方轮流追视、起跳伸爪，再目送蝴蝶飞走", t => {
  for (const reverse of [
    false,
    true
  ]) {
    const {
      pair, actions, props
    } = rehearse(t, butterfly, {
      reverse,
      top: true
    });

    assert.equal(props.length, 1);
    const [
      flight
    ] = props;

    assert.equal(flight.icon, "blue-butterfly");
    let previous = flight.at;

    for (const [
      index,
      pet
    ] of pair.entries()) {
      const jump = actions[index].find(cue => {
        return cue.gesture === "reach";
      });

      assert.equal(jump.effect, "bounce");
      assert.ok(jump.at > previous && jump.end < flight.end);
      const frame = (jump.at - flight.at) / flight.beat;

      const perch = flight.path[frame];

      assert.ok(Math.abs(perch.x - pet.x) < pet.size / 4);
      assert.ok(perch.y + flight.size / 2 < pet.y - pet.size / 2);
      assert.deepEqual(flight.path[frame - 2], perch);
      assert.ok(flight.path[frame + 1].y < perch.y);
      assert.ok(actions[1 - index].some(cue => {
        return cue.effect === "peek" && cue.at <= jump.at && cue.end >= jump.at;
      }));
      const watch = actions[index].at(-2);

      assert.equal(watch.facing, flight.to.x > pet.x ? "right" : "left");
      assert.equal(watch.end, flight.end);
      previous = jump.end;
    }
  }
});

test("一只固定在屏幕角落时，双方可以互换角色，礼物和蝴蝶在旋转后也不越界", t => {
  for (const fixed of [
    "left",
    "right"
  ]) {
    for (const reverse of [
      true,
      false
    ]) {
      for (const top of [
        true,
        false
      ]) {
        const options = {
          left: 69,
          right: 346,
          fixed,
          reverse,
          top
        };

        rehearse(t, gift, options);
        const {
          pair, actions, props
        } = rehearse(t, butterfly, options);

        if (top) {
          const index = pair.findIndex(pet => {
            return pet.fixed;
          });

          const stretch = actions[index].find(cue => {
            return cue.gesture === "reach";
          });

          const [
            flight
          ] = props;

          const point = flight.path[(stretch.at - flight.at) / flight.beat];

          assert.equal(stretch.effect, "squash");
          assert.ok(Math.abs(point.x - pair[index].x) > pair[index].size / 2);
        }
      }
    }
  }
});
