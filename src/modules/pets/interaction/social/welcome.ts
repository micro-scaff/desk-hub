/** 两只桌宠打招呼时传递同一颗爱心，再靠近蹭蹭。 */
import {
  Sparkles
} from "lucide-react";

import clamp from "../../utils/math/clamp";
import type IPoint from "../../types/geometry/IPoint";
import type Performer from "./Performer";
import encounter from "./encounter";
import meet from "./meet";

const beat = 180;

/**
 * 按可用宽度安排传递空间，固定的一只不离开原位。
 * @param a 递出爱心的宠物。
 * @param b 接住爱心的宠物。
 * @returns 第一次停步时中心相距的平均身位数，双固定时为零。
 */
function spacing(a: Performer, b: Performer): number {
  if (a.fixed && b.fixed) {
    return 0;
  }

  const unit = (a.size + b.size) / 2;

  const anchor = a.fixed ? a : b;

  const other = a.fixed ? b : a;

  const room = anchor.fixed
    ? Math.max(anchor.x, window.innerWidth - anchor.x) - other.size / 2
    : window.innerWidth - unit;

  return Math.min(1.36, (room - 1) / unit);
}

/**
 * 将心尖放在角色前掌上方，翅膀留在脸侧。
 * @param pet 当前停步的角色。
 * @param width 爱心连同翅膀的宽度，单位像素。
 * @returns 递出或接住时的道具中心。
 */
function hand(pet: Performer, width: number): IPoint {

  // 奶糖抬起的前掌在胸前，其他物种的伸爪或探头更靠近画幅前沿。
  const reach = pet.actor.kind === "cat" ? .22 : .32;

  return {
    x: pet.x + pet.direction * (reach * pet.size + .15 * width),
    y: pet.y + .21 * pet.size
  };
}

/**
 * 用等时间隔采样抛物线，接近最高点时放缓。
 * @param from 起点。
 * @param to 落点。
 * @param t 当前进度，范围为 0 至 1。
 * @param height 相对于直线路径的额外拱高，单位像素。
 * @returns 工作区内的道具中心。
 */
function arc(from: IPoint, to: IPoint, t: number, height = 0): IPoint {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t - 4 * height * t * (1 - t)
  };
}

/**
 * 按两侧体型确定碰鼻后头顶的悬停点，屏幕上沿留出翅膀高度。
 * @param a 左右任一侧的角色。
 * @param b 另一侧的角色。
 * @param width 道具宽度，单位像素。
 * @returns 两只宠物接触点正上方的爱心中心。
 */
function above(a: Performer, b: Performer, width: number): IPoint {
  const center = (a.x + b.x + a.direction * (a.size - b.size) * .3) / 2;

  const heads = Math.min(...[
    a,
    b
  ].map(pet => {
    const low = pet.actor.kind === "cat" || pet.actor.kind === "dog";

    return pet.y - pet.size * (low ? .39 : .52);
  }));

  return {
    x: clamp(center, width / 2, window.innerWidth - width / 2),
    y: Math.max(width / 4 + 2, heads - width / 4)
  };
}

/**
 * 两只宠物相向停步、低头递心、探头接住再轻弹。心飞过头顶后才合拢，避免穿过脸部。
 * @param a 发起者。
 * @param b 回应者。
 * @returns {void} 无返回值。
 */
export default function welcome(a: Performer, b: Performer): void {
  const distance = spacing(a, b);

  if (distance < 1.16) {
    encounter(a, b, "greet");

    return;
  }

  const smaller = Math.min(a.size, b.size);

  const width = clamp(smaller * .44, 26, 60);

  meet(a, b, distance, {
    headroom: width * .7
  });
  const start = a.time;

  const from = hand(a, width);

  const catchPoint = hand(b, width);

  a.act(5 * beat, "idle", "nod", {
    gesture: "reach"
  });
  b.act(5 * beat, "idle", "peek");
  a.act(4 * beat, "idle", "peek");
  b.act(3 * beat, "idle", "nod", {
    gesture: "reach"
  });
  b.act(4 * beat, "pet", "bounce");
  a.act(3 * beat, "idle", "nod");

  // 先在伸爪的瞬间停一拍，再用五拍传到对方手里。
  const via = [
    from
  ];

  for (let i = 1; i <= 5; i++) {
    via.push(arc(from, catchPoint, i / 5, smaller * .27));
  }

  const hover = above(a, b, width);

  hover.y += smaller * .09;
  via.push(catchPoint);

  for (let i = 1; i <= 4; i++) {
    via.push(arc(catchPoint, hover, i / 4, smaller * .13));
  }

  // 收拢时给体型较小的一只留出空间，接触动作由各物种的蹭蹭姿态负责。
  const contact = Math.max(.6, .84 * Math.max(a.size, b.size) / (a.size + b.size));

  const approach = a.time;

  meet(a, b, contact);
  const high = above(a, b, width);

  const touch = a.time;

  for (const pet of [
    a,
    b
  ]) {
    pet.act(4 * beat, "idle", "nod", {
      gesture: "reach"
    });
    pet.act(6 * beat, "pet", "sway", {
      gesture: "wink"
    });
  }

  // 按两只宠物实际靠近的时长补齐轨迹，碰鼻后再浮高两拍并停留。
  const rise = Math.ceil((touch - approach) / beat) + 2;

  for (let i = 1; i <= rise; i++) {
    via.push(arc(hover, high, i / rise));
  }

  via.push(high, high, high, high, high);
  a.stage.prop("winged-heart", start + beat, (via.length + 1) * beat, from, high, "#fa6388", width, via);
  const star = {
    x: high.x + a.direction * width * .76,
    y: high.y
  };

  a.stage.prop(Sparkles, touch + 2 * beat, 4 * beat, star, {
    x: star.x,
    y: Math.max(8, star.y - width / 3)
  }, "#e9a035", width * .39);
}
