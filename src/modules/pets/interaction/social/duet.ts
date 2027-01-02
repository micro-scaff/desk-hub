/**
 * 为两只桌宠编排无声对舞，音符与动作共用舞台时钟。
 */
import {
  Music2,
  Music4
} from "lucide-react";

import type Performer from "./Performer";
import meet from "./meet";

const beat = 320;

const rose = "#df587f";

const violet = "#7862dd";

/**
 * 靠近屏幕上沿时改用点头打拍，避免弹跳时头部出界。
 * @param pet 当前节拍的表演者。
 * @returns 原地弹跳或点头动作。
 */
function accent(pet: Performer): "bounce" | "nod" {
  return pet.y >= pet.size * .68 ? "bounce" : "nod";
}

/**
 * 用画幅对角线检查旋转一周需要的空间，兼顾停在屏幕边缘的固定角色。
 * @param pet 已迈出外侧舞步的角色。
 * @returns 当前身位能否完整旋转。
 */
function canTurn(pet: Performer): boolean {
  const {
    x, y, size
  } = pet;

  return Math.min(x, window.innerWidth - x, y, window.innerHeight - y) >= size * Math.SQRT1_2;
}

/**
 * 两只角色先交换长短两组节拍，再同步向外跳开、转身、合步和鞠躬。
 * @param a 先伸爪领舞的角色。
 * @param b 接住节拍并邀请合舞的角色。
 * @returns {void} 无返回值。
 */
export default function duet(a: Performer, b: Performer): void {
  const margin = Math.max(a.size, b.size) * .22;

  meet(a, b, 1.12, {
    behindA: .38 * a.size,
    behindB: .38 * b.size,
    headroom: margin,
    depth: margin
  });

  // 两拍领舞、两拍接舞，随即缩成一拍一答。
  a.emote(Music2, rose, 2 * beat);
  a.act(2 * beat, "idle", "sway", {
    gesture: "reach"
  });
  b.act(2 * beat, "idle", "peek");
  b.emote(Music4, violet, 2 * beat);
  b.act(2 * beat, "idle", accent(b), {
    gesture: "wink"
  });
  a.act(2 * beat, "idle", "nod");
  a.emote(Music2, rose, beat);
  a.act(beat, "idle", accent(a));
  b.act(beat, "idle", "squash");
  b.emote(Music4, violet, beat);
  b.act(beat, "idle", accent(b));
  a.act(beat, "idle", "squash");

  // 向外跳时仍面向舞伴。记住各自的落点，固定角色和遇到边界的角色不必补足步幅。
  const pair = [
    a,
    b
  ];

  const centers = pair.map(pet => {
    return pet.x;
  });

  for (const pet of pair) {
    pet.act(1.5 * beat, "idle", accent(pet), {
      x: pet.x - pet.direction * pet.size * .16,
      facing: pet.direction > 0 ? "right" : "left"
    });
  }

  const turn = canTurn(a) && canTurn(b) && Math.hypot(a.x - b.x, a.y - b.y) >= (a.size + b.size) * Math.SQRT1_2;

  a.emote(Music2, rose, 3 * beat);
  b.emote(Music4, violet, 3 * beat);

  for (const [
    index,
    pet
  ] of pair.entries()) {
    pet.act(3 * beat, "idle", turn ? "roll" : "sway", {
      gesture: "reach"
    });
    pet.act(1.5 * beat, "idle", accent(pet), {
      x: centers[index]
    });
    pet.act(2 * beat, "pet", "nod");
  }
}
