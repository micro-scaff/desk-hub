/** 一只蝴蝶轮流停在两位伙伴头顶，再从伸出的爪尖溜走。 */
import clamp from "../../utils/math/clamp";
import type IPoint from "../../types/geometry/IPoint";
import type Performer from "./Performer";
import meet from "./meet";

const beat = 180;

// 飞行时图案会向前倾斜 22 度，边缘按旋转后的外接框预留空间。
const margin = .67;

/**
 * 安排一次停靠和起跳。上沿空间不足时改停在耳侧，宠物留在原地伸爪。
 * @param pet 这次被蝴蝶选中的宠物。
 * @param friend 在对面追视的伙伴。
 * @param air 两只宠物之间的盘旋点。
 * @param size 蝴蝶宽度，单位像素。
 * @returns 从盘旋点飞到头顶再回到盘旋点的等时轨迹。
 */
function visit(pet: Performer, friend: Performer, air: IPoint, size: number): IPoint[] {
  const top = pet.y - pet.size / 2;

  const side = top < size * 1.2;

  const perch = {
    x: pet.x + pet.direction * (side ? pet.size * .48 + size * .5 : pet.size * .13),
    y: side ? top + size * margin : top - size * .52
  };

  const turn = {
    x: (air.x + perch.x) / 2,
    y: air.y + (perch.y - air.y) * .32
  };

  const lift = {
    x: perch.x + pet.direction * size * .3,
    y: Math.max(size * margin, perch.y - size - pet.size * .2)
  };

  pet.act(4 * beat, "idle", "peek", {
    tilt: -6 * pet.direction
  });
  friend.act(7 * beat, "idle", "peek");
  pet.act(3 * beat, "idle", undefined, {
    tilt: -5 * pet.direction
  });
  pet.act(5 * beat, "idle", !side && top > pet.size * .17 ? "bounce" : "squash", {
    gesture: "reach"
  });
  friend.act(5 * beat, "idle", "sway");

  return [
    turn,
    {
      x: perch.x,
      y: turn.y
    },
    {
      x: perch.x,
      y: (turn.y + perch.y) / 2
    },
    perch,
    perch,
    perch,
    perch,
    lift,
    {
      x: (lift.x + air.x) / 2,
      y: lift.y
    },
    turn,
    air,
    air
  ];
}

/**
 * 双方轮流抬头、伸爪和目送，共享一个持续飞行的道具。
 * @param a 第一只追蝶的宠物。
 * @param b 第二只追蝶的宠物。
 * @returns {void} 无返回值。
 */
export default function butterfly(a: Performer, b: Performer): void {
  const size = clamp(Math.min(a.size, b.size) * .32, 22, 56);

  const headroom = 2 * size + Math.max(a.size, b.size) * .2;

  meet(a, b, 1.58, {
    headroom
  });
  const start = a.time;

  const top = Math.min(a.y - a.size / 2, b.y - b.size / 2);

  const low = top < size * 1.2;

  const air = {
    x: (a.x + b.x + a.direction * (a.size - b.size) / 2) / 2,
    y: low ? top + size * 1.5 : Math.max(size * margin, top - headroom + size * margin)
  };

  const via = [
    ...visit(a, b, air, size),
    ...visit(b, a, air, size)
  ];

  // 固定位置靠近上沿时从两只宠物之间飞走，避免横穿脸部。
  const gap = Math.abs(a.x - b.x) - (a.size + b.size) / 2;

  const amplitude = low ? clamp(gap / 2 - size * margin, 0, size * .22) : size * .5;

  const direction = air.x < window.innerWidth / 2 ? 1 : -1;

  const exit = {
    x: low ? air.x : clamp(air.x + direction * size * 5, size, window.innerWidth - size),
    y: low ? Math.min(window.innerHeight - size, air.y + size * 4) : size * margin
  };

  for (let i = 1; i < 6; i++) {
    const sway = Math.sin(Math.PI * i / 3) * amplitude;

    via.push({
      x: air.x + (exit.x - air.x) * i / 6 + (low ? sway : 0),
      y: air.y + (exit.y - air.y) * i / 6 + (low ? 0 : Math.abs(sway))
    });
  }

  for (const point of [
    air,
    ...via,
    exit
  ]) {
    point.x = clamp(point.x, size * margin, window.innerWidth - size * margin);
  }

  a.stage.prop("blue-butterfly", start, (via.length + 1) * beat, air, exit, "#559ce5", size, via);

  for (const pet of [
    a,
    b
  ]) {
    pet.act(6 * beat, "idle", "peek", {
      facing: exit.x > pet.x ? "right" : "left"
    });
    pet.act(3 * beat, "pet", "nod");
  }
}
