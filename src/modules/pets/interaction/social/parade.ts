/**
 * 按真实显示尺寸排成队列，为末尾宠物保留出发位置和行进空间。
 */
import {
  Music2
} from "lucide-react";

import {
  clamp
} from "@/shared/utils/geometry";

import type Performer from "./Performer";

/**
 * 各只宠物错开起步，在靠近屏幕边界时反向出发。小鸭带队时小鸡模仿摆动。
 * @param cast 参与排队的宠物，至少两只。
 * @param waddle 是否为鸭子和小鸡的专属场景。
 * @returns {void} 无返回值。
 */
export default function parade(cast: Performer[], waddle: boolean): void {
  const width = window.innerWidth;

  const middle = cast.reduce((sum, pet) => {
    return sum + pet.x;
  }, 0) / cast.length;

  const base = Math.max(...cast.map(pet => {
    return pet.y + pet.size / 2;
  }));

  const direction = middle < width / 2 ? 1 : -1;

  if (!waddle) {
    cast.sort((a, b) => {
      return direction * (b.x - a.x);
    });
  }

  const total = cast.reduce((sum, pet) => {
    return sum + pet.size;
  }, 0);

  const length = Math.min(total, width * .76);

  const stride = Math.min(1.3 * total / cast.length, width - length);

  const center = clamp(middle, length / 2 + (direction < 0 ? stride : 0), width - length / 2 - (direction > 0 ? stride : 0));

  let next = center + direction * length / 2;

  for (const [
    index,
    pet
  ] of cast.entries()) {
    const slot = pet.size * length / total;

    const x = next - slot * direction / 2;

    const facing = direction > 0 ? "right" : "left";

    pet.direction = direction;

    pet.act(1300, "run", undefined, {
      x,
      y: base - pet.size / 2
    });
    next -= slot * direction;
    pet.act(250 + 210 * index, "idle", "nod", {
      facing
    });

    if (!index || waddle) {
      pet.emote(Music2, "#9a81df", 1200);
    }

    for (let step = 1; step <= 3; step++) {
      pet.act(620, "run", waddle ? "sway" : undefined, {
        x: x + direction * stride * step / 3
      });
    }

    pet.act(760, "pet", "bounce", {
      facing
    });
  }
}
