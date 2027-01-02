/** 两只宠物轮流俯身、跃过对方，按实际体型给起跳和落地留出空间。 */
import {
  Sparkles,
  Wind
} from "lucide-react";

import clamp from "../../utils/math/clamp";
import meet from "./meet";
import type Performer from "./Performer";

const segments = 12;

/**
 * 以伙伴为抛物线中点，起落共用同一地面。空间不足时只做原地小跳。
 * @param jumper 本轮起跳的宠物。
 * @param partner 俯身等待的伙伴。
 * @param height 脚底离地的最高距离，单位像素。
 * @param across 是否越过伙伴。
 * @returns {void} 无返回值。
 */
function jump(jumper: Performer, partner: Performer, height: number, across: boolean): void {
  const {
    x, y, direction, size
  } = jumper;

  const span = across ? 2 * (partner.x - x) : 0;

  const step = Math.round(clamp(78 * Math.sqrt(height / 105), 48, 116));

  // 先俯身，等前一只落地站稳再抬头，不在腾空途中切换下方的轮廓。
  partner.act(420, "rest", "squash");
  partner.act(segments * step + 260, "rest");
  jumper.act(420, "idle", "squash");
  jumper.stage.prop(Wind, jumper.time, 480, {
    x: x - direction * size * .2,
    y: y + size * .31
  }, {
    x: x - direction * size * .36,
    y: y + size * .11
  }, "#65adce", clamp(size * .2, 12, 28));

  for (let i = 1; i <= segments; i++) {
    const t = i / segments;

    jumper.act(step, across ? "run" : "idle", undefined, {
      x: x + span * t,
      y: y - 4 * height * t * (1 - t),
      airborne: height > 0,
      front: true
    });
  }

  jumper.act(260, "idle", "squash");

  if (across) {
    jumper.direction = -direction;
    partner.direction = direction;
  }

  jumper.act(410, "pet", "nod");
  partner.act(410, "idle", "peek");
}

/**
 * 为两次跳跃分别核算净空。横向间距小于双方半径之和时，起跳者脚底已经越过伙伴头顶。
 * @param a 首先起跳的宠物。
 * @param b 先俯身、再起跳的宠物。
 * @returns {void} 无返回值。
 */
export default function leapfrog(a: Performer, b: Performer): void {
  const unit = (a.size + b.size) / 2;

  const largest = Math.max(a.size, b.size);

  const margin = Math.max(8, largest * .06);

  const available = (window.innerWidth - largest - margin * 2) / (2 * unit);

  const spacing = clamp(available, 1.3, 1.8);

  // 线性连接采样点会比真实弧线稍低，额外扣除每段的最大插值误差。
  const clearance = 1 - 1 / spacing ** 2 - 1 / segments ** 2;

  const riseA = (b.size + 6) / clearance;

  const riseB = (a.size + 6) / clearance;

  const room = Math.max(a.size + riseA, b.size + riseB) + margin;

  if (spacing > available || room + margin > window.innerHeight) {
    const free = Math.max(0, window.innerHeight - largest);

    const height = Math.min(free * .8, unit * .42);

    meet(a, b, clamp(window.innerWidth / unit - 1, 0, 1.12), {
      headroom: height
    });
    jump(a, b, height, false);
    jump(b, a, height, false);
  } else {
    for (const jumper of [
      a,
      b
    ]) {
      const partner = jumper === a ? b : a;

      // 每次起跳前重新排位，不够向前走一轮时沿同一方向退回空处。
      meet(jumper, partner, spacing, {
        behindA: margin,
        behindB: spacing * unit + (jumper.size - partner.size) / 2 + margin,
        headroom: room - largest,
        depth: margin
      });
      jump(jumper, partner, jumper === a ? riseA : riseB, true);
    }
  }

  b.emote(Sparkles, "#f1ae3e", 640);
  a.act(680, "pet", "sway");
  b.act(680, "pet", "sway", {
    gesture: "wink"
  });
}
