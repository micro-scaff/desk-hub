/**
 * 为两只尺寸不同的角色计算相遇落点，统一对齐脚下的地面。
 */
import clamp from "../../utils/math/clamp";
import type Performer from "./Performer";
import travelTime from "./travelTime";

interface ISpace {
  behindA?: number;
  behindB?: number;
  depth?: number;
  headroom?: number;
}

/**
 * 按体型预留交互空间。固定角色和照顾来源保持原位，另一只从有空间的一侧靠近。
 * @param a 主角。
 * @param b 配角。
 * @param spacing 角色中心间距占双方平均身位的比例。
 * @param space 需要为后续表演留出的空间，单位像素。
 * @returns {void} 无返回值。
 */
export default function meet(a: Performer, b: Performer, spacing: number, space: ISpace = {}): void {
  if (b.fixed && !a.fixed) {
    meet(b, a, spacing);

    return;
  }

  let direction = a.x <= b.x ? 1 : -1;

  const width = window.innerWidth;

  const distance = (a.size + b.size) * spacing / 2;

  let firstX = a.x;

  let base = a.y + a.size / 2;

  if (!a.fixed) {
    const midpoint = (a.x + b.x) / 2;

    const target = midpoint - direction * distance / 2;

    const left = direction > 0 ? a.size / 2 : b.size / 2 + distance;

    const right = direction > 0 ? width - b.size / 2 - distance : width - a.size / 2;

    const room = Math.max(0, right - left);

    const before = Math.min(room, space.behindA ?? 0);

    const after = Math.min(room - before, space.behindB ?? 0);

    firstX = clamp(target, left + (direction > 0 ? before : after), right - (direction > 0 ? after : before));
    const floor = Math.max(base, b.y + b.size / 2, Math.max(a.size, b.size) + (space.headroom ?? 0));

    base = Math.min(floor, window.innerHeight - (space.depth ?? 0));
  } else if (!b.fixed) {
    const available = direction > 0 ? width - a.x : a.x;

    if (available < distance + b.size / 2 && available < width / 2) {
      direction *= -1;
    }
  }

  a.direction = direction;
  b.direction = -direction;
  const secondX = firstX + direction * distance;

  const approach = [
    {
      pet: a,
      x: firstX,
      y: base - a.size / 2
    },
    {
      pet: b,
      x: secondX,
      y: base - b.size / 2
    }
  ].map(({
    pet, x, y
  }) => {
    const steps = pet.fixed ? 0 : Math.hypot(x - pet.x, y - pet.y) / pet.size;

    return {
      pet,
      x,
      y,
      steps
    };
  });

  const longest = Math.max(...approach.map(item => {
    return item.steps;
  }));

  const duration = travelTime(longest);

  for (const {
    pet, x, y, steps
  } of approach) {
    pet.act(duration, steps > .1 ? "run" : "idle", undefined, {
      x,
      y
    });
  }
}
