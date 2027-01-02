/**
 * 在虚拟桌面上直接排演双宠对舞，检查接拍、合舞、固定位置与道具边界。
 */
import {
  Music2,
  Music4
} from "lucide-react";

import assert from "node:assert/strict";
import test from "node:test";

import Performer from "@/modules/pets/interaction/social/Performer";
import duet from "@/modules/pets/interaction/social/duet";

/**
 * 检查以中心定位的角色或道具是否完整留在工作区。
 * @param x 中心横坐标。
 * @param y 中心纵坐标。
 * @param size 正方形画幅的边长。
 * @returns {void} 无返回值。
 */
function inside(x, y, size) {
  const margin = Math.min(x, y, window.innerWidth - x, window.innerHeight - y);

  assert.ok(margin >= size / 2 - .001, `${x}, ${y} 处的 ${size} 像素画幅越界`);
}

/**
 * 用真实表演者编排两条时间线，检查每段动作都从上一段结束处接续。
 * @param first 领舞角色的初始位置和移动权限。
 * @param second 接舞角色的初始位置和移动权限。
 * @returns 两条动作时间线及同场音符的显示记录。
 */
function rehearse(first, second) {
  const notes = [];

  const tracks = {
    cat: [],
    dog: []
  };

  const stage = {

    /**
     * 记录实际指令并校验固定角色不发生平移。
     * @param actor 出演角色。
     * @param at 起始毫秒数。
     * @param duration 持续毫秒数。
     * @param cue 舞台的姿态与相对位移。
     * @returns {void} 无返回值。
     */
    act(actor, at, duration, cue) {
      const track = tracks[actor.kind];

      assert.equal(at, track.at(-1)?.end ?? 0);
      assert.ok(duration > 0);
      inside(actor.x + cue.dx, actor.y + cue.dy, actor.size);

      if (!actor.movable) {
        assert.equal(cue.dx, 0);
        assert.equal(cue.dy, 0);
      }

      track.push({
        ...cue,
        at,
        end: at + duration
      });
    },

    /**
     * 记录每个音符及其在角色头顶的上浮轨迹。
     * @param icon 图标。
     * @param at 起始毫秒数。
     * @param duration 持续毫秒数。
     * @param from 起点。
     * @param to 终点。
     * @param color 音符颜色。
     * @param size 图标边长。
     * @returns {void} 无返回值。
     */
    prop(icon, at, duration, from, to, color, size) {
      inside(from.x, from.y, size);
      inside(to.x, to.y, size);
      assert.ok(to.y < from.y);
      notes.push({
        icon,
        at,
        duration,
        color,
        x: from.x
      });
    }
  };

  const a = new Performer(stage, Object.freeze({
    ...first,
    kind: "cat"
  }));

  const b = new Performer(stage, Object.freeze({
    ...second,
    kind: "dog"
  }));

  duet(a, b);
  assert.equal(a.time, b.time);

  for (const track of Object.values(tracks)) {
    assert.equal(track.at(-1).effect, "nod");
    assert.equal(track.at(-1).pose, "pet");
    assert.equal(track.at(-1).dx, track[0].dx);
    assert.equal(track.at(-1).dy, track[0].dy);
  }

  return {
    ...tracks,
    notes
  };
}

/**
 * 设置本次排练可用的屏幕范围。
 * @param innerWidth 工作区宽度，单位像素。
 * @param innerHeight 工作区高度，单位像素。
 * @returns {void} 无返回值。
 */
function desktop(innerWidth, innerHeight) {
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      innerWidth,
      innerHeight
    }
  });
}

test.afterEach(() => {
  delete globalThis.window;
});

test("对舞先以长短拍交替回应，随后同时向外跳、旋转、合步和鞠躬", () => {
  desktop(1280, 720);
  const {
    cat, dog, notes
  } = rehearse({
    x: 160,
    y: 620,
    size: 138,
    movable: true
  }, {
    x: 1100,
    y: 624,
    size: 192,
    movable: true
  });

  assert.ok(cat[0].dx > 0 && dog[0].dx < 0);
  assert.equal(cat[1].gesture, "reach");
  assert.equal(dog[1].effect, "peek");
  assert.equal(dog[2].gesture, "wink");
  const [
    lead,
    answer,
    quick,
    reply,
    together,
    partner
  ] = notes;

  assert.equal(lead.at, cat[0].end);
  assert.equal(lead.icon, Music2);
  assert.equal(answer.icon, Music4);
  assert.notEqual(lead.color, answer.color);
  assert.ok(lead.x < answer.x);
  assert.equal(lead.at + lead.duration, answer.at);
  assert.equal(answer.at + answer.duration, quick.at);
  assert.equal(quick.duration * 2, lead.duration);
  assert.equal(quick.at + quick.duration, reply.at);
  assert.equal(quick.color, lead.color);
  assert.equal(reply.color, answer.color);
  assert.equal(together.at, partner.at);
  assert.ok(cat.at(-4).dx < cat[0].dx && dog.at(-4).dx > dog[0].dx);

  for (const track of [
    cat,
    dog
  ]) {
    assert.equal(track.at(-3).effect, "roll");
    assert.equal(track.at(-3).at, together.at);
    assert.ok(track.every(cue => {
      return cue.facing === (track === cat ? "right" : "left");
    }));
  }

  assert.equal(cat.at(-1).at, dog.at(-1).at);
});

test("窄桌面反向站位时固定角色留在原地，空间不足用摇摆接拍并避开屏幕上沿", () => {
  desktop(320, 203);

  for (const first of [
    false,
    true
  ]) {
    for (const second of [
      false,
      true
    ]) {
      const {
        cat, dog, notes
      } = rehearse({
        x: 220,
        y: 100,
        size: 200,
        movable: first
      }, {
        x: 37,
        y: 37,
        size: 74,
        movable: second
      });

      assert.equal(cat[1].facing, "left");
      assert.equal(dog[1].facing, "right");
      assert.equal(cat.at(-3).effect, "sway");
      assert.equal(dog.at(-3).effect, "sway");
      assert.ok(cat.every(cue => {
        return cue.effect !== "bounce";
      }));
      assert.equal(notes.length, 6);
    }
  }
});
