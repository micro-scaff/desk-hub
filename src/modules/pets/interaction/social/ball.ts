/**
 * 共享一颗球，所有来回传递使用同一个道具的落点。
 */
import {
  CircleHelp,
  Volleyball
} from "lucide-react";

import {
  clamp
} from "@/shared/utils/geometry";
import type {
  IPoint
} from "@/shared/utils/geometry";

import type Performer from "./Performer";
import meet from "./meet";

/**
 * 将球放在伸到身体前方的爪子或喙旁。
 * @param player 接球者。
 * @returns 球心位置。
 */
function paw(player: Performer): IPoint {
  return {
    x: player.x + player.direction * player.size * .32,
    y: player.y + player.size * .21
  };
}

/**
 * 将抛物线按时间分段，同一颗球离爪时上扬，落向对方时加快下落。
 * @param sender 拨球的宠物。
 * @param from 拨球位置。
 * @param to 目标位置。
 * @param size 球的直径。
 * @param color 球的颜色。
 * @returns {void} 无返回值。
 */
function pass(sender: Performer, from: IPoint, to: IPoint, size: number, color: string): void {
  const height = Math.min(size * 1.5, Math.max(0, Math.min(from.y, to.y) - size / 2));

  let previous = from;

  sender.stage.prop(Volleyball, sender.time, 260, from, from, color, size);

  for (let step = 1; step <= 4; step++) {
    const t = step / 4;

    const next = step === 4 ? to : {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t - 4 * height * t * (1 - t)
    };

    sender.stage.prop(Volleyball, sender.time + 260 + (step - 1) * 155, 155, previous, next, color, size);
    previous = next;
  }
}

/**
 * 普通伙伴轮流抢球，狗狗送来的球则被猫咪拍飞。
 * @param a 第一个送球的角色。
 * @param b 接球的角色。
 * @param fetch 是否为猫狗组合。
 * @returns {void} 无返回值。
 */
export default function ball(a: Performer, b: Performer, fetch: boolean): void {
  const size = clamp(Math.min(a.size, b.size) * .23, 16, 30);

  const color = "#f07351";

  const start = {
    x: a.x,
    y: a.y + a.size * .08
  };

  meet(a, b, 1.13, {
    behindA: fetch ? .58 * a.size : 0
  });
  let from = paw(a);

  if (fetch) {
    const mouth = {
      x: a.x + a.direction * a.size * .23,
      y: a.y + a.size * .05
    };

    a.stage.prop(Volleyball, 0, a.time, start, mouth, color, size);
    a.stage.prop(Volleyball, a.time, 450, mouth, from, color, size);
    a.act(450, "idle", "nod");
    b.act(450, "idle", "peek");
  }

  for (const sender of [
    a,
    b,
    a,
    b
  ]) {
    const receiver = sender === a ? b : a;

    const to = paw(receiver);

    if (fetch && sender === b) {

      // 狗狗目送球越过头顶，猫咪则若无其事地转身。
      to.x = clamp(a.x - a.direction * a.size * .96, size, window.innerWidth - size);
      to.y = Math.max(size / 2, to.y - .6 * a.size);
    }

    pass(sender, from, to, size, color);
    sender.act(550, "idle", "nod", {
      gesture: "reach"
    });
    sender.act(330, "idle");
    receiver.act(610, "idle", "peek");
    receiver.act(270, "idle", "squash");
    from = to;

    if (fetch && sender === b) {
      a.emote(CircleHelp, "#e8a23b");
      a.act(940, "idle", "shake", {
        facing: a.direction > 0 ? "left" : "right"
      });
      b.act(940, "pet", "sway", {
        facing: a.direction > 0 ? "right" : "left"
      });

      return;
    }
  }

  a.act(680, "pet", "bounce");
  b.act(680, "pet", "nod");
}
