/**
 * 追逐、搭车和擦肩而过共用舞台坐标；所有起跳和落地沿用宠物各自的身位。
 */
import {
  CircleAlert,
  Heart,
  Sparkles,
  Wind
} from "lucide-react";

import type Performer from "./Performer";
import meet from "./meet";

/**
 * 一只先轻碰同伴，再往余量多的一侧跑，让同伴晚半拍追上来。
 * @param a 第一只角色。
 * @param b 第二只角色。
 * @returns {void} 无返回值。
 */
function chase(a: Performer, b: Performer): void {
  const direction = a.x + b.x < window.innerWidth ? 1 : -1;

  const runner = direction * a.x > direction * b.x ? a : b;

  const follower = runner === a ? b : a;

  const stride = .72 * (a.size + b.size) * direction;

  runner.act(490, "idle", "nod", {
    gesture: "reach"
  });
  follower.act(490, "idle", "squash");
  follower.emote(CircleAlert, "#ed9843", 600);
  follower.act(420, "idle", "bounce");
  runner.act(1560, "run", undefined, {
    x: runner.x + stride
  });
  follower.act(1380, "run", undefined, {
    x: follower.x + stride
  });
  runner.act(240, "idle", "peek");
  follower.act(580, "idle", "nod", {
    gesture: "reach"
  });
  runner.act(580, "idle", "bounce");
}

/**
 * 小型宠物跳上龟壳或水豚背部，在同一时间内平移相同的距离，再跳下。
 * @param a 载客的宠物。
 * @param b 搭便车的小伙伴。
 * @returns {void} 无返回值。
 */
function ride(a: Performer, b: Performer): void {
  const sign = a.x < window.innerWidth / 2 ? 1 : -1;

  const distance = Math.min(1.12 * a.size, Math.max(0, (sign > 0 ? window.innerWidth - a.x : a.x) - Math.max(a.size, b.size) / 2));

  const facing = sign > 0 ? "right" : "left";

  const {
    x, y
  } = b;

  a.act(820, "idle", "nod", {
    facing
  });
  b.act(820, "idle", "bounce", {
    x: a.x - .1 * a.size * sign,
    y: a.y - a.size * .13 - b.size * .39,
    front: true,
    facing
  });
  b.emote(Heart, "#e87691");
  a.act(1850, "run", undefined, {
    x: a.x + distance * sign
  });
  b.act(1850, "idle", "sway", {
    x: b.x + distance * sign,
    front: true,
    facing
  });
  a.act(850, "pet", "nod");
  b.act(850, "idle", "bounce", {
    x: x + distance * sign,
    y,
    front: true
  });
}

/**
 * 编排需要两个角色均能自由走位的双宠动作。
 * @param a 主角，专属场景分别为企鹅、水豚或载客宠物。
 * @param b 配角。
 * @param story 追逐、乘车、滑行或绕圈。
 * @returns {void} 无返回值。
 */
export default function travel(a: Performer, b: Performer, story: "tag" | "ride" | "slide" | "orbit"): void {

  // 预留越过乌龟后的滑行距离，或者为小动物留出绕到水豚另一侧的空间。
  meet(a, b, story === "tag" ? .73 : .96, {
    behindA: story === "orbit" ? b.size : 0,
    behindB: story === "slide" ? Math.max(0, a.size * 1.87 - b.size / 2) : 0,
    depth: story === "orbit" ? b.size * .34 : 0
  });

  switch (story) {
    case "tag": {
      chase(a, b);

      break;
    }
    case "ride": {
      ride(a, b);

      break;
    }
    case "slide": {
      a.emote(Wind, "#4db3d7", 1400);
      a.act(1650, "run", undefined, {
        x: b.x + a.direction * a.size * 1.37,
        y: a.y + a.size * .14,
        front: true
      });
      b.act(1650, "run", undefined, {
        x: b.x + a.direction * b.size * .19
      });
      a.act(750, "idle", "squash");
      b.emote(CircleAlert, "#e59439", 690);
      b.act(750, "idle", "peek", {
        facing: a.direction > 0 ? "right" : "left"
      });

      break;
    }
    default: {

      // 从远侧绕到近侧时改变遮挡层次，水豚全程安静趴着。
      a.act(1680, "rest", undefined, {
        front: true
      });
      a.act(2330, "rest");
      const radius = b.x - a.x;

      const {
        y
      } = b;

      for (let step = 1; step <= 8; step++) {
        const angle = step * Math.PI / 4;

        b.act(420, "run", undefined, {
          x: a.x + radius * Math.cos(angle),
          y: y - b.size * .34 * Math.sin(angle),
          front: step > 4
        });
      }

      b.emote(Sparkles, "#efa939");
      b.act(650, "pet", "bounce");
    }
  }
}
